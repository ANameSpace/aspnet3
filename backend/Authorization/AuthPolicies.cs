namespace PSite3.Authorization;

public static class AuthPolicies
{
    public const string Admin = "Admin";
    public const string UserOwnerOrAdmin = "UserOwnerOrAdmin";
}

public static class AuthRoles
{
    public const string Admin = "Admin";
    public const string User = "User";
}
