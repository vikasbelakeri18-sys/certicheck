package com.certicheck;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.nio.file.Files;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.stream.Collectors;
@RestController
@RequestMapping("/api")
@CrossOrigin(origins={"http://localhost:5173","http://127.0.0.1:5173"})
public class ApiController {
 private final FirebaseIdentity identity; private final VerificationService verification; private final CertificateRepository repo; private final ReportService reports; private final ScreeningWorkflowService screeningWorkflow; private final ScreeningBatchRepository batchRepo;
 public ApiController(FirebaseIdentity i,VerificationService v,CertificateRepository r,ReportService reports,ScreeningWorkflowService screeningWorkflow,ScreeningBatchRepository batchRepo){identity=i;verification=v;repo=r;this.reports=reports;this.screeningWorkflow=screeningWorkflow;this.batchRepo=batchRepo;}
 private String uid(String auth){return identity.uid(auth);}
 @PostMapping("/batches/verify")
 public Map<String,Object> verify(@RequestHeader(value="Authorization",required=false) String auth,@RequestParam(value="organization",defaultValue="NPTEL") String organization,@RequestParam("files") List<MultipartFile> files)throws Exception{return verification.verify(uid(auth),organization,files);}
 @PostMapping("/screening/batches")
 public Map<String,Object> screeningBatch(@RequestHeader(value="Authorization",required=false) String auth,@RequestParam("organization") String organization,@RequestParam("files") List<MultipartFile> files)throws Exception{
  ScreeningBatch batch=screeningWorkflow.createAndStart(uid(auth),organization,files);
  return Map.of("batchId",batch.getBatchId(),"organization",batch.getOrganization(),"status",batch.getStatus(),"overallProgress",batch.getOverallProgress(),"activePhase",batch.getActivePhase(),"totalUploaded",batch.getTotalFiles());
 }
 @GetMapping("/screening/batches/{batchId}")
 public Map<String,Object> screeningBatchStatus(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable String batchId){
  String owner=uid(auth);ScreeningBatch batch=screeningWorkflow.getBatch(owner,batchId);
  List<CertificateRecord> records=repo.findByBatchIdAndOwnerUid(batchId,owner);
  Map<String,Object> out=new LinkedHashMap<>();
  out.put("batchId",batchId);out.put("organization",batch.getOrganization());
  out.put("status",batch.getStatus());out.put("activePhase",batch.getActivePhase());
  out.put("overallProgress",batch.getOverallProgress());out.put("currentFileName",batch.getCurrentFileName());
  out.put("totalUploaded",batch.getTotalFiles());out.put("completedCount",batch.getCompletedCount());
  out.put("failedCount",batch.getFailedCount());out.put("summary",verification.batchSummary(owner,batchId));
  out.put("results",verification.batchResults(owner,batchId));out.put("certificateProgress",records.stream().map(r->progressItem(r)).collect(Collectors.toList()));
  return out;
 }
 @GetMapping("/screening/batches/{batchId}/progress")
 public Map<String,Object> screeningProgress(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable String batchId){
  return screeningBatchStatus(auth,batchId);
 }
 @GetMapping("/screening/batches/{batchId}/results")
 public Map<String,Object> screeningResults(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable String batchId){
  String owner=uid(auth);
  return Map.of("batchId",batchId,"summary",verification.batchSummary(owner,batchId),"results",verification.batchResults(owner,batchId));
 }
 @GetMapping("/screening/certificates/{id}")
 public Map<String,Object> screeningCertificate(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable Long id){
  CertificateRecord r=owned(auth,id);return verification.resultItem(r);
 }
 @GetMapping("/screening/certificates/{id}/file")
 public ResponseEntity<byte[]> screeningCertificateFile(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable Long id)throws Exception{
  CertificateRecord r=owned(auth,id);java.nio.file.Path file=verification.certificateFile(r);
  if(file==null||!Files.exists(file)) throw new RuntimeException("Original certificate file not found");
  String lower=file.toString().toLowerCase(Locale.ROOT);
  MediaType type=lower.endsWith(".pdf")?MediaType.APPLICATION_PDF:lower.endsWith(".png")?MediaType.IMAGE_PNG:MediaType.IMAGE_JPEG;
  return ResponseEntity.ok().contentType(type).header(HttpHeaders.CONTENT_DISPOSITION,"inline; filename=\""+r.getFileName()+"\"").body(Files.readAllBytes(file));
 }
 @PostMapping("/screening/batches/{batchId}/retry")
 public Map<String,Object> retryFailed(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable String batchId){
  String owner=uid(auth);List<CertificateRecord> records=repo.findByBatchIdAndOwnerUid(batchId,owner);
  if(records.isEmpty()) throw new RuntimeException("Batch not found");
  int retried=verification.retryFailedBatch(owner,batchId);
  return Map.of("batchId",batchId,"retried",retried,"results",verification.batchResults(owner,batchId));
 }
 @GetMapping("/screening/batches/{batchId}/export")
 public ResponseEntity<byte[]> screeningExport(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable String batchId)throws Exception{
  String owner=uid(auth);List<CertificateRecord> rows=repo.findByBatchIdAndOwnerUid(batchId,owner);
  if(rows.isEmpty()) throw new RuntimeException("Batch not found");
  return ResponseEntity.ok()
   .header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=\"certicheck-"+batchId+".xlsx\"")
   .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
   .body(reports.xlsx(rows));
 }
 @GetMapping("/certificates")
 public List<Map<String,Object>> certificates(@RequestHeader(value="Authorization",required=false)String auth){
  return repo.findByOwnerUidOrderByCreatedAtDesc(uid(auth)).stream().map(this::dto).collect(Collectors.toList());
 }
 @GetMapping("/dashboard/summary")
 public Map<String,Object> summary(@RequestHeader(value="Authorization",required=false)String auth){
  List<CertificateRecord> all=repo.findByOwnerUidOrderByCreatedAtDesc(uid(auth));
  long screened=all.stream().filter(r->"COMPLETED".equals(r.getProcessingStatus())).count();
  long highRisk=all.stream().filter(r->r.getRiskScore()!=null&&r.getRiskScore()>=50).count();
  long pending=all.stream().filter(r->!"COMPLETED".equals(r.getProcessingStatus())).count();
  Map<String,Object> m=new LinkedHashMap<>();
  m.put("totalCertificatesUploaded",all.size());m.put("screenedCertificates",screened);
  m.put("highRiskCertificates",highRisk);m.put("pendingScreenings",pending);
  return m;
 }
 @GetMapping("/certificates/{id}")
 public Map<String,Object> certificate(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable Long id){
  CertificateRecord r=repo.findById(id).filter(x->x.getOwnerUid().equals(uid(auth))).orElseThrow(()->new RuntimeException("Certificate not found"));return dto(r);
 }
 @GetMapping("/certificates/{id}/ocr")
 public Map<String,Object> certificateOcr(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable Long id){
  CertificateRecord r=owned(auth,id);
  return verification.analyzeOcr(r);
 }
 @PostMapping("/certificates/{id}/ocr")
 public Map<String,Object> runCertificateOcr(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable Long id){
  CertificateRecord r=owned(auth,id);
  return verification.analyzeOcr(r);
 }
 @GetMapping("/certificates/{id}/qr")
 public Map<String,Object> certificateQr(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable Long id){
  CertificateRecord r=owned(auth,id);
  return verification.analyzeQr(r);
 }
 @PostMapping("/certificates/{id}/qr")
 public Map<String,Object> runCertificateQr(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable Long id){
  CertificateRecord r=owned(auth,id);
  return verification.analyzeQr(r);
 }
 @GetMapping("/certificates/{id}/forensics")
 public Map<String,Object> certificateForensics(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable Long id){
  CertificateRecord r=owned(auth,id);
  return verification.analyzeForensics(r);
 }
 @DeleteMapping("/certificates/{id}")
 public Map<String,Object> deleteCertificate(@RequestHeader(value="Authorization",required=false)String auth,@PathVariable Long id){
  CertificateRecord r=owned(auth,id);
  verification.deleteCertificate(r);
  return Map.of("deleted",true,"id",id);
 }
 private Map<String,Object> progressItem(CertificateRecord r){
  Map<String,Object> item=new LinkedHashMap<>();
  item.put("id",r.getId());item.put("fileName",r.getFileName());item.put("currentPhase",r.getCurrentPhase());
  item.put("phase1Status",r.getPhase1Status());item.put("phase2Status",r.getPhase2Status());
  item.put("phase3Status",r.getPhase3Status());item.put("phase4Status","NOT_USED");
  item.put("processingStatus",r.getProcessingStatus());item.put("errorMessage",r.getErrorMessage());
  item.put("riskScore",r.getRiskScore());item.put("riskLevel",r.getRiskLevel());item.put("tamperingStatus",r.getTamperingStatus());
  return item;
 }
 private CertificateRecord owned(String auth,Long id){
  String owner=uid(auth);
  return repo.findById(id).filter(x->owner.equals(x.getOwnerUid())).orElseThrow(()->new RuntimeException("Certificate not found"));
 }
 private Map<String,Object> dto(CertificateRecord r){
  Map<String,Object> m=new LinkedHashMap<>();
  m.put("id",r.getId());m.put("certificateName",r.getFileName());m.put("fileName",r.getFileName());
  m.put("issuingOrganization",r.getIssuingOrganization()!=null?r.getIssuingOrganization():r.getOrganization());
  m.put("studentName",r.getStudentName());m.put("courseName",r.getCourseName());
  m.put("courseId",r.getCourseId());m.put("courseDuration",r.getCourseDuration());
  m.put("certificateId",r.getCertificateId());m.put("completionDate",r.getCompletionDate());
  m.put("issueDate",r.getIssueDate());m.put("gradeOrScore",r.getGradeOrScore());
  m.put("assignmentMarks",r.getAssignmentMarks());m.put("examinationMarks",r.getExaminationMarks());
  m.put("uncertainFields",r.getUncertainFields());m.put("otherDetails",r.getOtherDetails());
  m.put("extractedText",r.getExtractedText());m.put("geminiStatus",r.getGeminiStatus());
  m.put("geminiStructuredJson",r.getGeminiStructuredJson());
  m.put("qrPayload",r.getQrPayload());m.put("qrAnalysisStatus",r.getQrAnalysisStatus());
  m.put("verificationStatus",r.getVerificationStatus());m.put("verificationEvidence",r.getVerificationEvidence());
  m.put("riskScore",r.getRiskScore());m.put("riskLevel",r.getRiskLevel());m.put("assessment",r.getAssessment());m.put("createdAt",r.getCreatedAt());
  return m;
 }
 @PostMapping("/users/sync")
 public Map<String,Object> sync(@RequestHeader(value="Authorization",required=false)String auth,@RequestBody Map<String,Object> body){String id=uid(auth);return Map.of("user",Map.of("firebaseUid",id,"fullName",Objects.toString(body.get("fullName"),"")));}
 @GetMapping("/users/profile")
 public Map<String,Object> profile(@RequestHeader(value="Authorization",required=false)String auth){return Map.of("firebaseUid",uid(auth),"fullName","","phoneNumber","");}
 @PutMapping("/users/profile")
 public Map<String,Object> updateProfile(@RequestHeader(value="Authorization",required=false)String auth,@RequestBody Map<String,Object> body){return Map.of("firebaseUid",uid(auth),"fullName",Objects.toString(body.get("fullName"),""),"phoneNumber",Objects.toString(body.get("phoneNumber"),""));}
}
