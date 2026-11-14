using Microsoft.AspNetCore.Authorization;

namespace PSite3.Authorization;

public sealed class UserOwnerOrAdminRequirement : IAuthorizationRequirement
{
}
