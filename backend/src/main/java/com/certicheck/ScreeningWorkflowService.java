package com.certicheck;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ScreeningWorkflowService {
 private final ScreeningBatchRepository batchRepo;
 private final CertificateRepository certificateRepo;
 private final VerificationService verification;
 @Value("${app.storage-dir}") private String storage;

 public ScreeningWorkflowService(ScreeningBatchRepository batchRepo, CertificateRepository certificateRepo, VerificationService verification) {
  this.batchRepo=batchRepo; this.certificateRepo=certificateRepo; this.verification=verification;
 }

 public ScreeningBatch createAndStart(String uid, String organization, List<MultipartFile> files) throws Exception {
  if(files==null || files.isEmpty() || files.size()>10) throw new IllegalArgumentException("Upload between 1 and 10 NPTEL certificates.");
  if(organization!=null && !organization.isBlank() && !"NPTEL".equalsIgnoreCase(organization)) throw new IllegalArgumentException("CertiCheck currently accepts NPTEL certificates only.");
  Set<String> seen=new HashSet<>();
  for(MultipartFile file:files) {
   String name=Objects.requireNonNullElse(file.getOriginalFilename(),"certificate").toLowerCase(Locale.ROOT);
   if(!(name.endsWith(".pdf") || name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg"))) throw new IllegalArgumentException("Unsupported file type: "+name+". Upload PDF, PNG, JPG or JPEG.");
   if(file.isEmpty() || file.getSize()>10L*1024*1024) throw new IllegalArgumentException("Each certificate must be between 1 byte and 10 MB.");
   String key=name+"|"+file.getSize();
   if(!seen.add(key)) throw new IllegalArgumentException("Duplicate certificate detected: "+name);
  }

  String batchId=UUID.randomUUID().toString();
  ScreeningBatch batch=new ScreeningBatch();
  batch.setBatchId(batchId); batch.setOwnerUid(uid); batch.setOrganization("NPTEL");
  batch.setTotalFiles(files.size()); batch.setCompletedCount(0); batch.setFailedCount(0);
  batch.setOverallProgress(0); batch.setActivePhase("PHASE_1_TEXT_EXTRACTION"); batch.setStatus("PROCESSING");
  batch.setCurrentFileName(files.get(0).getOriginalFilename());
  batchRepo.save(batch);

  Path dir=Paths.get(storage,batchId); Files.createDirectories(dir);
  for(MultipartFile file:files) {
   String name=Objects.requireNonNullElse(file.getOriginalFilename(),"certificate");
   Path saved=dir.resolve(UUID.randomUUID()+"-"+Paths.get(name).getFileName());
   file.transferTo(saved);
   CertificateRecord record=new CertificateRecord();
   record.setBatchId(batchId); record.setOwnerUid(uid); record.setFileName(name);
   record.setOrganization("NPTEL"); record.setSelectedOrganization("NPTEL");
   record.setProcessingStatus("PROCESSING"); record.setCurrentPhase("PHASE_1_TEXT_EXTRACTION");
   record.setPhase1Status("WAITING"); record.setPhase2Status("WAITING"); record.setPhase3Status("WAITING");
   record.setPhase4Status("NOT_USED"); record.setTamperingStatus("REVIEW_REQUIRED");
   record.setGeminiStatus("NOT_RECORDED");
   certificateRepo.save(record);
  }
  Thread thread=new Thread(()->processBatch(uid,batchId),"certicheck-screening-"+batchId);
  thread.setDaemon(true); thread.start();
  return batch;
 }

 private void processBatch(String uid,String batchId) {
  ScreeningBatch batch=batchRepo.findByBatchIdAndOwnerUid(batchId,uid).orElse(null);
  if(batch==null) return;
  List<CertificateRecord> records=certificateRepo.findByBatchIdAndOwnerUid(batchId,uid);
  processPhase(batch,records,"PHASE_1_TEXT_EXTRACTION","phase1");
  processPhase(batch,records,"PHASE_2_DOCUMENT_ANALYSIS","phase2");
  processPhase(batch,records,"PHASE_3_RISK_ASSESSMENT","phase3");
  int completed=0,failed=0;
  for(CertificateRecord record:certificateRepo.findByBatchIdAndOwnerUid(batchId,uid)) {
   if("COMPLETED".equals(record.getProcessingStatus())) completed++;
   if("FAILED".equals(record.getProcessingStatus())) failed++;
  }
  batch.setCompletedCount(completed); batch.setFailedCount(failed); batch.setOverallProgress(100);
  batch.setActivePhase("COMPLETED"); batch.setStatus("COMPLETED"); batch.setCurrentFileName(null);
  batch.setUpdatedAt(Instant.now()); batchRepo.save(batch);
 }

 private void processPhase(ScreeningBatch batch,List<CertificateRecord> records,String phase,String phaseKey) {
  batch.setActivePhase(phase); batch.setStatus("PROCESSING"); batch.setUpdatedAt(Instant.now()); batchRepo.save(batch);
  for(CertificateRecord record:records) {
   batch.setCurrentFileName(record.getFileName()); batch.setUpdatedAt(Instant.now()); batchRepo.save(batch);
   try {
    switch(phaseKey) {
     case "phase1" -> verification.processTextPhase(record);
     case "phase2" -> verification.processForensicsPhase(record);
     case "phase3" -> verification.processRiskAssessmentPhase(record);
     default -> throw new IllegalStateException("Unknown screening phase");
    }
   } catch(Exception e) {
    record.setErrorMessage(e.getMessage()==null?"Phase processing failed":e.getMessage());
    record.setProcessingStatus("FAILED");
    if("phase1".equals(phaseKey)) record.setPhase1Status("FAILED");
    if("phase2".equals(phaseKey)) record.setPhase2Status("FAILED");
    if("phase3".equals(phaseKey)) record.setPhase3Status("FAILED");
    certificateRepo.save(record);
   }
  }
  int phaseIndex=List.of("PHASE_1_TEXT_EXTRACTION","PHASE_2_DOCUMENT_ANALYSIS","PHASE_3_RISK_ASSESSMENT").indexOf(phase)+1;
  batch.setOverallProgress(phaseIndex*33); batch.setUpdatedAt(Instant.now()); batchRepo.save(batch);
 }

 public ScreeningBatch getBatch(String uid,String batchId) {
  return batchRepo.findByBatchIdAndOwnerUid(batchId,uid).orElseThrow(()->new RuntimeException("Batch not found"));
 }
}
