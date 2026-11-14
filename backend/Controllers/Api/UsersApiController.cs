using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PSite3.Authorization;
using PSite3.Models.DTOs.Users;
using PSite3.Services.Interfaces;

namespace PSite3.Controllers.Api;

[Route("api/users")]
[ApiController]
[Authorize]
public class UsersApiController : ApiControllerBase
{
    private readonly IUserService _users;
    private readonly IAuthorizationService _authorization;

    public UsersApiController(IUserService users, IAuthorizationService authorization)
    {
        _users = users;
        _authorization = authorization;
    }

    [HttpGet]
    [Authorize(Policy = AuthPolicies.Admin)]
    public async Task<ActionResult<IEnumerable<UserDto>>> GetUsers(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken cancellationToken = default)
        => FromPagedResult(await _users.GetPagedAsync(page, pageSize, cancellationToken));

    [HttpGet("{id}")]
    public async Task<ActionResult<UserDto>> GetUser(
        int id,
        CancellationToken cancellationToken = default)
    {
        if (!await CanAccessUserAsync(id))
        {
            return Forbid();
        }

        return FromResult(await _users.GetByIdAsync(id, cancellationToken));
    }

    [HttpPost]
    [Authorize(Policy = AuthPolicies.Admin)]
    public async Task<ActionResult<UserDto>> CreateUser(
        CreateUserDto dto,
        CancellationToken cancellationToken = default)
        => CreatedFromResult(
            await _users.CreateAsync(dto, cancellationToken),
            nameof(GetUser),
            user => user.IdUser);

    [HttpPut("{id}")]
    public async Task<ActionResult<bool>> UpdateUser(
        int id,
        UpdateUserDto dto,
        CancellationToken cancellationToken = default)
    {
        if (!await CanAccessUserAsync(id))
        {
            return Forbid();
        }

        // Обычный пользователь может редактировать свой профиль, но не может
        // менять себе роль или флаг активности — это доступно только Admin.
        if (!await IsAdminAsync())
        {
            var current = await _users.GetByIdAsync(id, cancellationToken);
            if (current.IsSuccess
                && current.Value is not null
                && (dto.RoleId != current.Value.RoleId || dto.IsActive != current.Value.IsActive))
            {
                return Forbid();
            }
        }

        return FromResult(await _users.UpdateAsync(id, dto, cancellationToken));
    }

    [HttpPatch("{id}")]
    public async Task<ActionResult<bool>> PatchUser(
        int id,
        PatchUserDto dto,
        CancellationToken cancellationToken = default)
    {
        if (!await CanAccessUserAsync(id))
        {
            return Forbid();
        }

        // Повышение собственной роли и изменение IsActive — только для Admin.
        if (!await IsAdminAsync() && (dto.RoleId.HasValue || dto.IsActive.HasValue))
        {
            return Forbid();
        }

        return FromResult(await _users.PatchAsync(id, dto, cancellationToken));
    }

    [HttpDelete("{id}")]
    public async Task<ActionResult<bool>> DeleteUser(
        int id,
        CancellationToken cancellationToken = default)
    {
        if (!await CanAccessUserAsync(id))
        {
            return Forbid();
        }

        return FromResult(await _users.DeleteAsync(id, cancellationToken));
    }

    private async Task<bool> CanAccessUserAsync(int id)
        => (await _authorization.AuthorizeAsync(User, id, AuthPolicies.UserOwnerOrAdmin)).Succeeded;

    private async Task<bool> IsAdminAsync()
        => (await _authorization.AuthorizeAsync(User, AuthPolicies.Admin)).Succeeded;
}
