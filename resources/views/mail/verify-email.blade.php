<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Verifikasi email Anda</title>
</head>
<body style="margin:0; padding:0; background:#f4f3fb; font-family:'Helvetica Neue',Helvetica,Arial,sans-serif; color:#1c1b22;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f3fb; padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px; background:#ffffff; border-radius:18px; overflow:hidden; border:1px solid #e8e6f4;">
                    <tr>
                        <td style="padding:28px 32px 8px;">
                            <span style="display:inline-block; width:28px; height:28px; border-radius:9px; background:#1c1b22; color:#ffffff; font-size:14px; font-weight:700; line-height:28px; text-align:center; vertical-align:middle;">L</span>
                            <span style="font-size:14px; font-weight:600; letter-spacing:-0.01em; vertical-align:middle; margin-left:8px;">Lumara AI</span>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:8px 32px 0;">
                            <p style="margin:0 0 6px; font-size:11px; letter-spacing:0.14em; text-transform:uppercase; color:#8b5cf6; font-weight:600;">Verifikasi Akun</p>
                            <h1 style="margin:0 0 16px; font-size:24px; line-height:1.25; letter-spacing:-0.02em;">Halo {{ $name }}, konfirmasi email Anda</h1>
                            <p style="margin:0 0 12px; font-size:14px; line-height:1.7; color:#55525f;">
                                Terima kasih sudah membuat akun Lumara AI. Klik tombol di bawah untuk memverifikasi
                                <strong style="color:#1c1b22;">{{ $name }}</strong> sebagai pemilik alamat email ini.
                            </p>
                            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0;">
                                <tr>
                                    <td style="border-radius:999px; background:#1c1b22;">
                                        <a href="{{ $url }}" style="display:inline-block; padding:13px 26px; font-size:13.5px; font-weight:600; color:#ffffff; text-decoration:none;">Verifikasi Email &rarr;</a>
                                    </td>
                                </tr>
                            </table>
                            <p style="margin:0 0 6px; font-size:12px; line-height:1.6; color:#8a8798;">
                                Tautan berlaku selama {{ $expiresIn }} menit dan hanya dapat dipakai sekali.
                            </p>
                            <p style="margin:0 0 24px; font-size:12px; line-height:1.6; color:#8a8798; word-break:break-all;">
                                Jika tombol tidak berfungsi, salin tautan ini ke peramban:<br>
                                <a href="{{ $url }}" style="color:#7c3aed; text-decoration:underline;">{{ $url }}</a>
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:18px 32px 28px; border-top:1px solid #efedf8;">
                            <p style="margin:0 0 4px; font-size:11.5px; line-height:1.6; color:#8a8798;">
                                Jika Anda tidak membuat akun Lumara AI, abaikan email ini &mdash; tidak ada perubahan yang terjadi.
                            </p>
                            <p style="margin:0; font-size:11px; color:#a7a4b4;">
                                Lumara AI &middot; email otomatis, mohon tidak dibalas.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
