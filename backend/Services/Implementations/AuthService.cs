using System;
using System.Collections.Generic;
using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using PSite3.Authentication;
using PSite3.Authorization;
using PSite3.Models;
using PSite3.Models.DTOs.Auth;
using PSite3.Repositories.Interfaces;
using PSite3.Services.Common;
using PSite3.Services.Interfaces;

namespace PSite3.Services.Implementations;

public class AuthService : IAuthService
{
    private readonly IUserRepository _users;
    private readonly IRoleRepository _roles;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly JwtOptions _jwtOptions;
    private readonly string _defaultRole;

    public AuthService(
        IUserRepository users,
        IRoleRepository roles,
        IPasswordHasher<User> passwordHasher,
        IOptions<JwtOptions> jwtOptions,
        IConfiguration configuration)
    {
        _users = users;
        _roles = roles;
        _passwordHasher = passwordHasher;
        _jwtOptions = jwtOptions.Value;
        _defaultRole = configuration["Auth:DefaultRole"] ?? AuthRoles.User;
    }

    public async Task<ServiceResult<AuthResponseDto>> RegisterAsync(
        RegisterRequestDto dto,
        CancellationToken cancellationToken = default)
    {
        var userName = dto.UserName.Trim();

        if (await _users.UserNameExistsAsync(userName, null, cancellationToken))
        {
            return ServiceResult<AuthResponseDto>.Conflict(
                $"Пользователь с именем «{userName}» уже существует.");
        }

        var role = await _roles.FirstOrDefaultAsync(r => r.Name == _defaultRole, cancellationToken);
        if (role is null)
        {
            return ServiceResult<AuthResponseDto>.Validation(
                $"Роль «{_defaultRole}» не настроена в системе.");
        }

        var user = new User
        {
            UserName = userName,
            Email = dto.Email.Trim(),
            RoleId = role.IdRole,
            IsActive = true
        };

        user.Hash = _passwordHasher.HashPassword(user, dto.Password);

        await _users.AddAsync(user, cancellationToken);
        await _users.SaveChangesAsync(cancellationToken);

        var created = await _users.GetByUserNameAsync(user.UserName, cancellationToken) ?? user;

        return ServiceResult<AuthResponseDto>.Ok(CreateResponse(created, role.Name));
    }

    public async Task<ServiceResult<AuthResponseDto>> LoginAsync(
        LoginRequestDto dto,
        CancellationToken cancellationToken = default)
    {
        var user = await _users.GetByUserNameAsync(dto.UserName.Trim(), cancellationToken);
        if (user is null)
        {
            return ServiceResult<AuthResponseDto>.Unauthorized(
                "Неверное имя пользователя или пароль.");
        }

        var verification = _passwordHasher.VerifyHashedPassword(user, user.Hash, dto.Password);
        if (verification == PasswordVerificationResult.Failed)
        {
            return ServiceResult<AuthResponseDto>.Unauthorized(
                "Неверное имя пользователя или пароль.");
        }

        if (!user.IsActive)
        {
            return ServiceResult<AuthResponseDto>.Forbidden(
                "Учётная запись отключена администратором.");
        }

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.Hash = _passwordHasher.HashPassword(user, dto.Password);
            _users.Update(user);
            await _users.SaveChangesAsync(cancellationToken);
        }

        var roleName = user.Role?.Name ?? _defaultRole;

        return ServiceResult<AuthResponseDto>.Ok(CreateResponse(user, roleName));
    }

    private AuthResponseDto CreateResponse(User user, string roleName)
    {
        var now = DateTime.UtcNow;
        var expiresAtUtc = now.AddMinutes(Math.Max(1, _jwtOptions.AccessTokenMinutes));

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.IdUser.ToString(CultureInfo.InvariantCulture)),
            new("role", roleName),
            new(JwtRegisteredClaimNames.UniqueName, user.UserName),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwtOptions.Key));
        var credentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _jwtOptions.Issuer,
            audience: _jwtOptions.Audience,
            claims: claims,
            notBefore: now,
            expires: expiresAtUtc,
            signingCredentials: credentials);

        return new AuthResponseDto
        {
            AccessToken = new JwtSecurityTokenHandler().WriteToken(token),
            ExpiresAtUtc = expiresAtUtc,
            User = new AuthUserDto
            {
                Id = user.IdUser,
                UserName = user.UserName,
                Email = user.Email,
                Role = roleName
            }
        };
    }
}
