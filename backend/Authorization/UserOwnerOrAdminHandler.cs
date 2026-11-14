using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;

namespace PSite3.Authorization;

/// <summary>
/// Разрешает доступ к ресурсу пользователя, если текущий пользователь — его владелец,
/// либо если текущий пользователь имеет роль Admin.
/// </summary>
public sealed class UserOwnerOrAdminHandler
    : AuthorizationHandler<UserOwnerOrAdminRequirement, int>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        UserOwnerOrAdminRequirement requirement,
        int resourceUserId)
    {
        if (context.User.IsInRole(AuthRoles.Admin))
        {
            context.Succeed(requirement);
            return Task.CompletedTask;
        }

        var currentUserId = context.User.FindFirstValue(JwtRegisteredClaimNames.Sub)
                            ?? context.User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (int.TryParse(currentUserId, out var userId) && userId == resourceUserId)
        {
            context.Succeed(requirement);
        }

        return Task.CompletedTask;
    }
}
