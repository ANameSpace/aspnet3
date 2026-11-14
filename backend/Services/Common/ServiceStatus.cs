namespace PSite3.Services.Common;

public enum ServiceStatus
{
    Ok = 0,
    Created = 1,
    NoContent = 2,
    NotFound = 3,
    ValidationError = 4,
    Conflict = 5,
    Unauthorized = 6,
    Forbidden = 7
}
