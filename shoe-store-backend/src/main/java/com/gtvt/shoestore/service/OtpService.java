package com.gtvt.shoestore.service;

import com.gtvt.shoestore.common.AppException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

/**
 * Dịch vụ gửi và xác thực mã OTP 6 số cho số điện thoại di động thật tại Việt Nam.
 * Hỗ trợ tích hợp cổng SMS thật (eSMS.vn) qua biến môi trường hoặc chạy SMS Sandbox khi demo nội bộ.
 */
@Slf4j
@Service
public class OtpService {

    // Đầu số di động thật của các nhà mạng Việt Nam (Viettel, Mobifone, Vinaphone, Vietnamobile, Gmobile, Reddi/Wintel)
    public static final Pattern VN_MOBILE_PATTERN =
            Pattern.compile("^(03[2-9]|05[25689]|07[06-9]|08[1-9]|09[0-9])[0-9]{7}$");

    private static final int OTP_EXPIRY_SECONDS = 180; // 3 phút
    private static final int RESEND_COOLDOWN_SECONDS = 60; // 60 giây giữa 2 lần gửi
    private static final int MAX_VERIFY_ATTEMPTS = 5;

    private final SecureRandom random = new SecureRandom();
    private final Map<String, OtpEntry> otpStore = new ConcurrentHashMap<>();

    @Value("${app.sms.esms-api-key:}")
    private String esmsApiKey;

    @Value("${app.sms.esms-secret-key:}")
    private String esmsSecretKey;

    @Value("${app.sms.brandname:ShoeStore}")
    private String smsBrandname;

    public record OtpSendResult(
            boolean sent,
            String maskedPhone,
            int expiresInSeconds,
            int resendCooldownSeconds,
            String channel,
            String demoOtp,
            String message
    ) {}

    private static final class OtpEntry {
        final String code;
        final Instant createdAt;
        final Instant expiresAt;
        int failedAttempts;

        OtpEntry(String code, Instant createdAt, Instant expiresAt) {
            this.code = code;
            this.createdAt = createdAt;
            this.expiresAt = expiresAt;
            this.failedAttempts = 0;
        }
    }

    public String normalizeAndValidateVnPhone(String rawPhone) {
        if (rawPhone == null || rawPhone.isBlank()) {
            throw new AppException("Vui lòng nhập số điện thoại di động Việt Nam", HttpStatus.BAD_REQUEST);
        }
        String phone = rawPhone.trim().replaceAll("[\\s.-]", "");
        if (phone.startsWith("+84")) {
            phone = "0" + phone.substring(3);
        } else if (phone.startsWith("84") && phone.length() == 11) {
            phone = "0" + phone.substring(2);
        }
        if (!VN_MOBILE_PATTERN.matcher(phone).matches()) {
            throw new AppException(
                    "Số điện thoại không đúng đầu số di động thật tại Việt Nam (VD: 09x, 08x, 07x, 05x, 03x — đủ 10 số)",
                    HttpStatus.BAD_REQUEST
            );
        }
        return phone;
    }

    public OtpSendResult sendRegistrationOtp(String rawPhone) {
        String phone = normalizeAndValidateVnPhone(rawPhone);
        Instant now = Instant.now();

        OtpEntry existing = otpStore.get(phone);
        if (existing != null) {
            long elapsed = Duration.between(existing.createdAt, now).getSeconds();
            if (elapsed < RESEND_COOLDOWN_SECONDS) {
                long wait = RESEND_COOLDOWN_SECONDS - elapsed;
                throw new AppException(
                        "Vui lòng đợi " + wait + " giây nữa trước khi yêu cầu gửi lại mã OTP",
                        HttpStatus.TOO_MANY_REQUESTS
                );
            }
        }

        String code = String.format("%06d", random.nextInt(1_000_000));
        otpStore.put(phone, new OtpEntry(code, now, now.plusSeconds(OTP_EXPIRY_SECONDS)));

        String masked = maskPhone(phone);
        boolean realSmsConfigured = esmsApiKey != null && !esmsApiKey.isBlank()
                && esmsSecretKey != null && !esmsSecretKey.isBlank();

        if (realSmsConfigured) {
            boolean delivered = dispatchViaEsms(phone, code);
            if (!delivered) {
                throw new AppException("Không thể gửi tin nhắn SMS OTP qua nhà mạng lúc này, vui lòng thử lại sau", HttpStatus.BAD_GATEWAY);
            }
            return new OtpSendResult(
                    true, masked, OTP_EXPIRY_SECONDS, RESEND_COOLDOWN_SECONDS,
                    "SMS_REAL", null,
                    "Mã OTP 6 số đã được gửi tới số điện thoại " + masked
            );
        }

        log.info("[OTP-SANDBOX] Phone={} | OTP={} (valid {}s)", phone, code, OTP_EXPIRY_SECONDS);
        return new OtpSendResult(
                true, masked, OTP_EXPIRY_SECONDS, RESEND_COOLDOWN_SECONDS,
                "SMS_SANDBOX", code,
                "Mã xác thực OTP đã được gửi tới " + masked + " (chế độ SMS Sandbox demo)"
        );
    }

    public void verifyAndConsumeOtp(String rawPhone, String inputCode) {
        String phone = normalizeAndValidateVnPhone(rawPhone);
        if (inputCode == null || !inputCode.trim().matches("^[0-9]{6}$")) {
            throw new AppException("Vui lòng nhập đầy đủ mã OTP gồm 6 chữ số", HttpStatus.BAD_REQUEST);
        }

        OtpEntry entry = otpStore.get(phone);
        if (entry == null) {
            throw new AppException("Chưa có mã OTP cho số điện thoại này hoặc mã đã được sử dụng. Vui lòng bấm Gửi mã OTP.", HttpStatus.BAD_REQUEST);
        }
        if (Instant.now().isAfter(entry.expiresAt)) {
            otpStore.remove(phone);
            throw new AppException("Mã OTP đã hết hạn (quá 3 phút). Vui lòng gửi lại mã mới.", HttpStatus.BAD_REQUEST);
        }
        if (!entry.code.equals(inputCode.trim())) {
            entry.failedAttempts++;
            if (entry.failedAttempts >= MAX_VERIFY_ATTEMPTS) {
                otpStore.remove(phone);
                throw new AppException("Bạn đã nhập sai mã OTP quá 5 lần. Vui lòng yêu cầu mã OTP mới.", HttpStatus.BAD_REQUEST);
            }
            int left = MAX_VERIFY_ATTEMPTS - entry.failedAttempts;
            throw new AppException("Mã OTP không chính xác (còn " + left + " lần thử)", HttpStatus.BAD_REQUEST);
        }

        otpStore.remove(phone);
    }

    private boolean dispatchViaEsms(String phone, String code) {
        try {
            String content = "Ma xac thuc dang ky ShoeStore cua ban la: " + code + ". Hieu luc 3 phut.";
            String url = "https://rest.esms.vn/MainService.svc/json/SendMultipleMessage_V4_get"
                    + "?Phone=" + URLEncoder.encode(phone, StandardCharsets.UTF_8)
                    + "&Content=" + URLEncoder.encode(content, StandardCharsets.UTF_8)
                    + "&ApiKey=" + URLEncoder.encode(esmsApiKey.trim(), StandardCharsets.UTF_8)
                    + "&SecretKey=" + URLEncoder.encode(esmsSecretKey.trim(), StandardCharsets.UTF_8)
                    + "&SmsType=2&Brandname=" + URLEncoder.encode(smsBrandname.trim(), StandardCharsets.UTF_8);

            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
            HttpRequest req = HttpRequest.newBuilder().uri(URI.create(url)).timeout(Duration.ofSeconds(10)).GET().build();
            HttpResponse<String> resp = client.send(req, HttpResponse.BodyHandlers.ofString());
            log.info("[OTP-ESMS] phone={} status={} body={}", phone, resp.statusCode(), resp.body());
            return resp.statusCode() == 200 && resp.body() != null && resp.body().contains("\"CodeResult\":\"100\"");
        } catch (Exception ex) {
            log.error("[OTP-ESMS] Failed to send SMS to {}", phone, ex);
            return false;
        }
    }

    private String maskPhone(String phone) {
        if (phone == null || phone.length() < 7) return phone;
        return phone.substring(0, 4) + "***" + phone.substring(phone.length() - 3);
    }
}
