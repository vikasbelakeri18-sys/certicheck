package com.certicheck;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface CertificateRepository extends JpaRepository<CertificateRecord,Long> {
 List<CertificateRecord> findByOwnerUidOrderByCreatedAtDesc(String ownerUid);
 List<CertificateRecord> findByBatchIdAndOwnerUid(String batchId,String ownerUid);
 long countByOwnerUid(String ownerUid);
}
