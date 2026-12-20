package com.certicheck;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
public interface ScreeningBatchRepository extends JpaRepository<ScreeningBatch,Long> {
 Optional<ScreeningBatch> findByBatchIdAndOwnerUid(String batchId,String ownerUid);
}
