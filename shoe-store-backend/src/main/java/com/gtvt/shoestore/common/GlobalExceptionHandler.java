package com.gtvt.shoestore.common;

import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.sql.SQLException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Pattern ORA_CUSTOM_PATTERN =
            Pattern.compile("ORA-(20\\d{3}):\\s*([^\\r\\n]+)");

    @ExceptionHandler(AppException.class)
    public ResponseEntity<ApiResponse<Void>> handleAppException(AppException ex) {
        return ResponseEntity.status(ex.getStatus())
                .body(ApiResponse.error(ex.getMessage(), ex.getErrorCode()));
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ApiResponse<Void>> handleBadCredentials(BadCredentialsException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(ApiResponse.error("Email/SĐT hoặc mật khẩu không chính xác", "BAD_CREDENTIALS"));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAccessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(ApiResponse.error("Bạn không có quyền truy cập chức năng này", "FORBIDDEN"));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidation(MethodArgumentNotValidException ex) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .map(FieldError::getDefaultMessage)
                .collect(Collectors.joining("; "));
        return ResponseEntity.badRequest()
                .body(ApiResponse.error(msg.isBlank() ? "Dữ liệu đầu vào không hợp lệ" : msg, "VALIDATION_ERROR"));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiResponse<Void>> handleMaxUpload(MaxUploadSizeExceededException ex) {
        return ResponseEntity.badRequest()
                .body(ApiResponse.error("Kích thước file tải lên vượt quá giới hạn 5MB", "FILE_TOO_LARGE"));
    }

    @ExceptionHandler({DataAccessException.class, SQLException.class})
    public ResponseEntity<ApiResponse<Void>> handleDatabaseException(Exception ex) {
        String fullMsg = extractFullMessage(ex);
        log.warn("Oracle DB Exception: {}", fullMsg);

        // 1. Giải mã trực tiếp RAISE_APPLICATION_ERROR(-20005 .. -20052) từ Trigger & Package Oracle
        Matcher m = ORA_CUSTOM_PATTERN.matcher(fullMsg);
        if (m.find()) {
            String oraCode = "ORA-" + m.group(1);
            String cleanMsg = m.group(2).replaceAll("\\s*ORA-\\d+:.*$", "").trim();
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error(cleanMsg, oraCode));
        }

        // 2. Giải mã các ràng buộc UNIQUE / Function-based Unique Index & CHECK của Oracle
        String upper = fullMsg.toUpperCase();
        if (upper.contains("UQ_DC_KH_MAC_DINH")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("Mỗi khách hàng chỉ được có tối đa 1 địa chỉ mặc định", "ORA_UQ_DEFAULT_ADDR"));
        }
        if (upper.contains("UQ_ANH_CHINH_SP_MAU")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("Mỗi phối màu của sản phẩm chỉ được đặt tối đa 1 ảnh chính", "ORA_UQ_PRIMARY_IMAGE"));
        }
        if (upper.contains("UQ_TK_EMAIL") || upper.contains("UQ_KH_EMAIL") || upper.contains("UQ_NV_EMAIL")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("Địa chỉ Email này đã được sử dụng trên hệ thống", "ORA_DUPLICATE_EMAIL"));
        }
        if (upper.contains("UQ_TK_SDT") || upper.contains("UQ_KH_SDT") || upper.contains("UQ_NV_SDT") || upper.contains("UQ_NCC_SDT")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("Số điện thoại này đã được đăng ký trên hệ thống", "ORA_DUPLICATE_PHONE"));
        }
        if (upper.contains("UQ_BT_SKU")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("Mã SKU biến thể đã tồn tại", "ORA_DUPLICATE_SKU"));
        }
        if (upper.contains("UQ_BT_SP_MAU_SIZE")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("Biến thể cùng Màu sắc và Kích cỡ này đã tồn tại cho sản phẩm", "ORA_DUPLICATE_VARIANT"));
        }
        if (upper.contains("UQ_SP_CODE") || upper.contains("UQ_SP_SLUG")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("Mã sản phẩm hoặc đường dẫn slug bị trùng lặp", "ORA_DUPLICATE_PRODUCT"));
        }
        if (upper.contains("UQ_KM_CODE")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("Mã khuyến mãi này đã tồn tại", "ORA_DUPLICATE_VOUCHER"));
        }
        if (upper.contains("UQ_DG_CTDH")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("Bạn đã gửi đánh giá cho sản phẩm trong đơn hàng này rồi", "ORA_DUPLICATE_REVIEW"));
        }
        if (upper.contains("CK_SIZE_EU")) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Size giày EU phải nằm trong khoảng 35 - 50 với bước nhảy 0.5 (VD: 40, 40.5, 41)", "ORA_CK_SIZE_EU"));
        }
        if (upper.contains("CK_DH_LYDO_HUY")) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Bắt buộc phải nhập lý do khi hủy đơn hoặc trả hàng", "ORA_CK_CANCEL_REASON"));
        }
        if (upper.contains("ORA-02292")) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("Không thể xóa dữ liệu đã phát sinh giao dịch liên quan; vui lòng chuyển sang trạng thái Ngừng hoạt động", "ORA-02292"));
        }

        return ResponseEntity.badRequest()
                .body(ApiResponse.error("Lỗi ràng buộc cơ sở dữ liệu Oracle: " + summarize(fullMsg), "ORACLE_DB_ERROR"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGeneral(Exception ex) {
        String fullMsg = extractFullMessage(ex);
        Matcher m = ORA_CUSTOM_PATTERN.matcher(fullMsg);
        if (m.find()) {
            return handleDatabaseException(ex);
        }
        log.error("Unhandled error", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.error(ex.getMessage() != null ? ex.getMessage() : "Lỗi hệ thống không xác định", "INTERNAL_ERROR"));
    }

    private String extractFullMessage(Throwable t) {
        StringBuilder sb = new StringBuilder();
        Throwable cur = t;
        int depth = 0;
        while (cur != null && depth < 10) {
            if (cur.getMessage() != null) {
                sb.append(cur.getMessage()).append(" | ");
            }
            cur = cur.getCause();
            depth++;
        }
        return sb.toString();
    }

    private String summarize(String msg) {
        return msg.length() > 220 ? msg.substring(0, 220) + "..." : msg;
    }
}
