using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using PSite3.Models.DTOs.Auth;
using PSite3.Services.Interfaces;

namespace PSite3.Controllers.Api;

[Route("api/auth")]
[ApiController]
public class AuthApiController : ApiControllerBase
{
    private readonly IAuthService _auth;

    public AuthApiController(IAuthService auth)
    {
        _auth = auth;
    }

    /// <summary>
    /// Регистрирует нового пользователя с ролью User и сразу выдаёт JWT access-токен.
    /// </summary>
    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponseDto>> Register(
        RegisterRequestDto dto,
        CancellationToken cancellationToken = default)
        => FromResult(await _auth.RegisterAsync(dto, cancellationToken));

    /// <summary>
    /// Проверяет логин и пароль и выдаёт JWT access-токен.
    /// </summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(
        LoginRequestDto dto,
        CancellationToken cancellationToken = default)
        => FromResult(await _auth.LoginAsync(dto, cancellationToken));
}
