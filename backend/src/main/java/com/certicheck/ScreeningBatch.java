package com.certicheck;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name="screening_batches", indexes=@Index(name="idx_screen_batch_owner", columnList="ownerUid,batchId"))
public class ScreeningBatch {
 @Id
 @GeneratedValue(strategy=GenerationType.IDENTITY)
 private Long id;
 @Column(unique=true, nullable=false)
 private String batchId;
 @Column(nullable=false)
 private String ownerUid;
 @Column(nullable=false)
 private String organization;
 private Integer totalFiles;
 private Integer completedCount;
 private Integer failedCount;
 private Integer overallProgress;
 private String activePhase;
 private String status;
 private String currentFileName;
 private Instant createdAt=Instant.now();
 private Instant updatedAt=Instant.now();

 public Long getId(){return id;}
 public String getBatchId(){return batchId;} public void setBatchId(String v){batchId=v;}
 public String getOwnerUid(){return ownerUid;} public void setOwnerUid(String v){ownerUid=v;}
 public String getOrganization(){return organization;} public void setOrganization(String v){organization=v;}
 public Integer getTotalFiles(){return totalFiles;} public void setTotalFiles(Integer v){totalFiles=v;}
 public Integer getCompletedCount(){return completedCount;} public void setCompletedCount(Integer v){completedCount=v;}
 public Integer getFailedCount(){return failedCount;} public void setFailedCount(Integer v){failedCount=v;}
 public Integer getOverallProgress(){return overallProgress;} public void setOverallProgress(Integer v){overallProgress=v;}
 public String getActivePhase(){return activePhase;} public void setActivePhase(String v){activePhase=v;}
 public String getStatus(){return status;} public void setStatus(String v){status=v;}
 public String getCurrentFileName(){return currentFileName;} public void setCurrentFileName(String v){currentFileName=v;}
 public Instant getCreatedAt(){return createdAt;} public void setCreatedAt(Instant v){createdAt=v;}
 public Instant getUpdatedAt(){return updatedAt;} public void setUpdatedAt(Instant v){updatedAt=v;}
}
