package com.gtvt.shoestore.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.gtvt.shoestore.common.AppException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
public class MediaStorageService {

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp"
    );
    private static final long MAX_BYTES = 5L * 1024 * 1024;

    private final Path uploadDir;
    private final String baseUrl;
    private final Cloudinary cloudinary;

    public record UploadResult(String url, String publicId) {}

    public MediaStorageService(
            @Value("${app.upload.local-dir:uploads}") String localDir,
            @Value("${app.upload.base-url:http://localhost:8080}") String baseUrl,
            @Value("${app.cloudinary.cloud-name:}") String cloudName,
            @Value("${app.cloudinary.api-key:}") String apiKey,
            @Value("${app.cloudinary.api-secret:}") String apiSecret
    ) {
        this.uploadDir = Paths.get(localDir).toAbsolutePath().normalize();
        this.baseUrl = baseUrl.replaceAll("/+$", "");
        if (cloudName != null && !cloudName.isBlank()
                && apiKey != null && !apiKey.isBlank()
                && apiSecret != null && !apiSecret.isBlank()) {
            this.cloudinary = new Cloudinary(ObjectUtils.asMap(
                    "cloud_name", cloudName.trim(),
                    "api_key", apiKey.trim(),
                    "api_secret", apiSecret.trim(),
                    "secure", true
            ));
            log.info("MediaStorageService: Đang sử dụng Cloudinary ({})", cloudName.trim());
        } else {
            this.cloudinary = null;
            log.info("MediaStorageService: Chưa cấu hình Cloudinary -> sử dụng lưu trữ local tại {}", this.uploadDir);
        }
    }

    public UploadResult uploadImage(MultipartFile file, String subFolder) {
        if (file == null || file.isEmpty()) {
            throw new AppException("File ảnh không được để trống");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new AppException("Kích thước ảnh tối đa là 5MB");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType.toLowerCase())) {
            throw new AppException("Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WEBP");
        }

        if (cloudinary != null) {
            try {
                @SuppressWarnings("unchecked")
                Map<String, Object> uploadRes = cloudinary.uploader().upload(
                        file.getBytes(),
                        ObjectUtils.asMap(
                                "folder", "shoe_store/" + (subFolder != null ? subFolder : "products"),
                                "resource_type", "image"
                        )
                );
                return new UploadResult(
                        String.valueOf(uploadRes.get("secure_url")),
                        String.valueOf(uploadRes.get("public_id"))
                );
            } catch (IOException e) {
                throw new AppException("Không thể tải ảnh lên Cloudinary: " + e.getMessage());
            }
        }

        // Fallback lưu xuống thư mục local ./uploads/{subFolder}/
        try {
            String folder = (subFolder == null || subFolder.isBlank()) ? "products" : subFolder;
            Path targetFolder = uploadDir.resolve(folder);
            Files.createDirectories(targetFolder);

            String ext = getExtension(file.getOriginalFilename(), contentType);
            String filename = UUID.randomUUID().toString().replace("-", "") + ext;
            Path dest = targetFolder.resolve(filename);
            Files.copy(file.getInputStream(), dest, StandardCopyOption.REPLACE_EXISTING);

            String relativeKey = "local:" + folder + "/" + filename;
            String fullUrl = baseUrl + "/uploads/" + folder + "/" + filename;
            return new UploadResult(fullUrl, relativeKey);
        } catch (IOException e) {
            throw new AppException("Lỗi lưu file ảnh local: " + e.getMessage());
        }
    }

    public void deleteImage(String publicId, String anhUrl) {
        try {
            if (publicId != null && !publicId.isBlank()) {
                if (publicId.startsWith("local:")) {
                    Path localFile = uploadDir.resolve(publicId.substring("local:".length())).normalize();
                    if (localFile.startsWith(uploadDir)) {
                        Files.deleteIfExists(localFile);
                    }
                    return;
                }
                if (cloudinary != null) {
                    cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
                    return;
                }
            }
            if (anhUrl != null && anhUrl.contains("/uploads/")) {
                String rel = anhUrl.substring(anhUrl.indexOf("/uploads/") + "/uploads/".length());
                Path localFile = uploadDir.resolve(rel).normalize();
                if (localFile.startsWith(uploadDir)) {
                    Files.deleteIfExists(localFile);
                }
            }
        } catch (Exception e) {
            log.warn("Không thể xóa file ảnh vật lý ({}): {}", publicId, e.getMessage());
        }
    }

    private String getExtension(String originalName, String contentType) {
        if (originalName != null && originalName.contains(".")) {
            String ext = originalName.substring(originalName.lastIndexOf('.')).toLowerCase();
            if (ext.matches("\\.(jpg|jpeg|png|webp)")) {
                return ext;
            }
        }
        if ("image/png".equalsIgnoreCase(contentType)) return ".png";
        if ("image/webp".equalsIgnoreCase(contentType)) return ".webp";
        return ".jpg";
    }
}
