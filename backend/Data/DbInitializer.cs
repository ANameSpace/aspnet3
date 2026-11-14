using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using PSite3.Authorization;
using PSite3.Models;

namespace PSite3.Data;

/// <summary>
/// Идемпотентно создаёт роли Admin/User и (в Development) тестового администратора.
/// </summary>
public static class DbInitializer
{
    public static async Task InitializeAsync(
        IServiceProvider services,
        IConfiguration configuration,
        ILogger logger,
        CancellationToken cancellationToken = default)
    {
        using var scope = services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopContext>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<User>>();

        var userRole = await context.Roles
            .FirstOrDefaultAsync(r => r.Name == AuthRoles.User, cancellationToken);

        if (userRole is null)
        {
            userRole = new Role { Name = AuthRoles.User };
            context.Roles.Add(userRole);
        }

        var adminRole = await context.Roles
            .FirstOrDefaultAsync(r => r.Name == AuthRoles.Admin, cancellationToken);

        if (adminRole is null)
        {
            adminRole = new Role { Name = AuthRoles.Admin };
            context.Roles.Add(adminRole);
        }

        if (context.ChangeTracker.HasChanges())
        {
            await context.SaveChangesAsync(cancellationToken);
            logger.LogInformation("Базовые роли {UserRole}/{AdminRole} проверены и созданы при необходимости.",
                AuthRoles.User, AuthRoles.Admin);
        }

        var adminUserName = configuration["Seed:AdminUserName"]?.Trim();
        var adminEmail = configuration["Seed:AdminEmail"]?.Trim();
        var adminPassword = configuration["Seed:AdminPassword"];

        if (string.IsNullOrWhiteSpace(adminUserName)
            || string.IsNullOrWhiteSpace(adminEmail)
            || string.IsNullOrWhiteSpace(adminPassword))
        {
            return;
        }

        var admin = await context.Users
            .FirstOrDefaultAsync(u => u.UserName == adminUserName, cancellationToken);

        if (admin is null)
        {
            admin = new User
            {
                UserName = adminUserName,
                Email = adminEmail,
                RoleId = adminRole.IdRole,
                IsActive = true
            };
            admin.Hash = passwordHasher.HashPassword(admin, adminPassword);

            context.Users.Add(admin);
            await context.SaveChangesAsync(cancellationToken);

            logger.LogInformation("Создан тестовый администратор {AdminUserName}.", adminUserName);
            return;
        }

        if (admin.RoleId != adminRole.IdRole)
        {
            admin.RoleId = adminRole.IdRole;
            await context.SaveChangesAsync(cancellationToken);
            logger.LogInformation("Пользователь {AdminUserName} переведён в роль {AdminRole}.",
                adminUserName, AuthRoles.Admin);
        }
    }
}
