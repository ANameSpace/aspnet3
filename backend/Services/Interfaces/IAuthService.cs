using PSite3.Models.DTOs.Auth;
using PSite3.Services.Common;

namespace PSite3.Services.Interfaces;

public interface IAuthService
{
    Task<ServiceResult<AuthResponseDto>> RegisterAsync(
        RegisterRequestDto dto,
        CancellationToken cancellationToken = default);

    Task<ServiceResult<AuthResponseDto>> LoginAsync(
        LoginRequestDto dto,
        CancellationToken cancellationToken = default);
}
