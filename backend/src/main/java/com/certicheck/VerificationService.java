package com.certicheck;
import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.google.zxing.*;
import com.google.zxing.client.j2se.BufferedImageLuminanceSource;
import com.google.zxing.multi.GenericMultipleBarcodeReader;
import com.google.zxing.common.HybridBinarizer;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.text.TextPosition;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.*;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.*;
import java.util.regex.*;

@Service
public class VerificationService {
 private final CertificateRepository repo; private final ObjectMapper mapper=new ObjectMapper();
 @Value("${app.storage-dir}") private String storage;
 @Value("${app.tesseract.command:tesseract}") private String tesseract;
 @Value("${app.gemini.api-key:}") private String geminiKey;
 @Value("${app.gemini.model:gemini-2.5-flash}") private String geminiModel;
 @Value("${app.ocr.service-url:http://127.0.0.1:8000}") private String ocrServiceUrl;
 public VerificationService(CertificateRepository r){repo=r;}

 public Map<String,Object> verify(String uid,String organization,List<MultipartFile> files) throws Exception {
  if(files==null||files.isEmpty()||files.size()>10) throw new IllegalArgumentException("Upload between 1 and 10 files.");
  if(!"NPTEL".equalsIgnoreCase(organization)) throw new IllegalArgumentException("CertiCheck currently accepts NPTEL certificates only.");
  String batch=UUID.randomUUID().toString();
  Set<String> seen=new HashSet<>(); int duplicates=0,officialUnavailable=0;
  List<Map<String,Object>> results=new ArrayList<>();
  Path dir=Paths.get(storage,batch); Files.createDirectories(dir);
  for(MultipartFile file:files) {
   String name=Objects.requireNonNullElse(file.getOriginalFilename(),"certificate");
   CertificateRecord rec=new CertificateRecord();
   rec.setBatchId(batch);rec.setOwnerUid(uid);rec.setFileName(name);rec.setSelectedOrganization(organization);
   rec.setOrganization(organization);rec.setProcessingStatus("FAILED");rec.setTamperingStatus("REVIEW_REQUIRED");
   rec.setGeminiStatus("NOT_RECORDED");
   try {
    String ext=name.toLowerCase(Locale.ROOT);
    if(!(ext.endsWith(".pdf")||ext.endsWith(".png")||ext.endsWith(".jpg")||ext.endsWith(".jpeg"))) throw new IllegalArgumentException("Unsupported file: "+name);
    if(file.isEmpty()||file.getSize()>10L*1024*1024) throw new IllegalArgumentException("Empty or oversized file: "+name);
    Path saved=dir.resolve(UUID.randomUUID()+"-"+Paths.get(name).getFileName()); file.transferTo(saved);
    Map<String,Object> extracted=extractWithOcrService(saved,name,organization);
    String text=Objects.toString(extracted.get("text"),"");
    Map<String,String> fields=extractFields(text);
    Map<String,Object> structured=(Map<String,Object>)extracted.get("structured_data");
    if(structured!=null) {
     fields.put("studentName",firstNonBlank(Objects.toString(structured.get("student_name"),null),fields.get("studentName")));
     fields.put("courseName",firstNonBlank(Objects.toString(structured.get("course_name"),null),fields.get("courseName")));
     fields.put("courseId",firstNonBlank(Objects.toString(structured.get("course_id"),null),fields.get("courseId")));
     fields.put("certificateId",firstNonBlank(Objects.toString(structured.get("certificate_id"),null),fields.get("certificateId")));
     fields.put("completionDate",firstNonBlank(Objects.toString(structured.get("completion_date"),null),fields.get("completionDate")));
     applyGeminiStructured(rec,structured);
    } else {
     rec.setGeminiStatus("NOT_CONFIGURED");
    }
    rec.setExtractedText(text);
    rec.setStudentName(fields.get("studentName"));rec.setCourseName(fields.get("courseName"));rec.setCertificateId(fields.get("certificateId"));
    rec.setCompletionDate(fields.get("completionDate"));
    List<String> qr=decodeQr(saved);
    String payload=String.join("\\n",qr); String qrHash=qr.isEmpty()?null:sha256(qr.stream().sorted().reduce("",(a,b)->a+"|"+b));
    Map<String,Object> forensics=analyzeForensics(rec);
    List<String> findings=new ArrayList<>(); int risk=0;
    String qrName=credentialField(payload,"name"); String qrCourse=credentialField(payload,"course"); String qrId=credentialField(payload,"id");
    if(qrName!=null&&fields.get("studentName")!=null&&!normalize(qrName).equals(normalize(fields.get("studentName")))){findings.add("Student name differs from QR credential.");risk+=35;}
    if(qrCourse!=null&&fields.get("courseName")!=null&&!normalize(qrCourse).equals(normalize(fields.get("courseName")))){findings.add("Course name differs from QR credential.");risk+=25;}
    if(qrId!=null&&fields.get("certificateId")!=null&&!normalize(qrId).equals(normalize(fields.get("certificateId")))){findings.add("Certificate identifier differs from QR credential.");risk+=30;}
    boolean duplicate=false;
    if(qrHash!=null){duplicate=!seen.add(qrHash)||repo.findAll().stream().anyMatch(old->uid.equals(old.getOwnerUid())&&qrHash.equals(old.getQrHash()));if(duplicate){findings.add("Same decoded QR payload found on another certificate.");risk+=30;duplicates++;}}
    risk=Math.min(100,risk);
    String level=risk>=80?"VERY_HIGH":risk>=60?"HIGH":risk>=40?"ELEVATED":risk>=20?"MODERATE":"LOW";
    String assessment=qr.isEmpty()?"INCONCLUSIVE":risk>=40?"POSSIBLE_TAMPERING":"PARTIALLY_VERIFIED";
    String tamperingStatus=findings.isEmpty()?(text.isBlank()?"REVIEW_REQUIRED":"NOT_DETECTED"): "SUSPECTED";
    if(text.isBlank()) tamperingStatus="REVIEW_REQUIRED";
    rec.setQrPayload(payload);rec.setQrHash(qrHash);rec.setRiskScore(risk);rec.setRiskLevel(level);rec.setAssessment(assessment);
    rec.setOfficialStatus("MANUAL_REVIEW_REQUIRED");rec.setFindingsJson(mapper.writeValueAsString(findings));
    rec.setProcessingStatus("COMPLETED");rec.setTamperingStatus(tamperingStatus);
    rec.setTamperingType(findings.isEmpty()?"NOT_IDENTIFIED":findings.get(0));
    Map<String,Object> tamperingEvidence=new LinkedHashMap<>();
    tamperingEvidence.put("findings",findings);
    tamperingEvidence.put("forensics",forensics);
    rec.setTamperingEvidence(mapper.writeValueAsString(tamperingEvidence));
    rec.setOcrConfidence(confidenceFromExtracted(extracted));
    officialUnavailable++;
   } catch(Exception e) {
    rec.setProcessingStatus("FAILED");rec.setTamperingStatus("ANALYSIS_FAILED");rec.setTamperingType("NOT_AVAILABLE");
    rec.setTamperingEvidence("Processing failed.");rec.setErrorMessage(e.getMessage()==null?"Certificate processing failed":e.getMessage());
    rec.setRiskScore(0);rec.setRiskLevel("LOW");rec.setAssessment("FAILED");rec.setOfficialStatus("NOT_AVAILABLE");
    rec.setFindingsJson("[]");
   }
   repo.save(rec);
   results.add(resultItem(rec));
  }
  Map<String,Object> summary=new LinkedHashMap<>();
  summary.put("totalUploaded",results.size());
  summary.put("successfullyProcessed",results.stream().filter(r->"COMPLETED".equals(r.get("processingStatus"))).count());
  summary.put("notDetected",results.stream().filter(r->"NOT_DETECTED".equals(r.get("tamperingStatus"))).count());
  summary.put("suspectedTampering",results.stream().filter(r->"SUSPECTED".equals(r.get("tamperingStatus"))).count());
  summary.put("reviewRequired",results.stream().filter(r->"REVIEW_REQUIRED".equals(r.get("tamperingStatus"))).count());
  summary.put("failed",results.stream().filter(r->"FAILED".equals(r.get("processingStatus"))).count());
  summary.put("verifiedCertificates",results.stream().filter(r->"VERIFIED".equals(r.get("verificationStatus"))).count());
  summary.put("mismatchesDetected",results.stream().filter(r->"MISMATCH_DETECTED".equals(r.get("verificationStatus"))||"INFORMATION_MISMATCH".equals(r.get("qrConsistency"))).count());
  summary.put("unableToVerify",results.stream().filter(r->"UNABLE_TO_VERIFY".equals(r.get("verificationStatus"))).count());
  summary.put("verifiedCertificates",results.stream().filter(r->"VERIFIED".equals(r.get("verificationStatus"))).count());
  summary.put("mismatchesDetected",results.stream().filter(r->"MISMATCH_DETECTED".equals(r.get("verificationStatus"))||"INFORMATION_MISMATCH".equals(r.get("qrConsistency"))).count());
  summary.put("unableToVerify",results.stream().filter(r->"UNABLE_TO_VERIFY".equals(r.get("verificationStatus"))).count());
  Map<String,Object> out=new LinkedHashMap<>();out.put("batchId",batch);out.put("organization",organization);
  out.put("total",files.size());out.put("summary",summary);out.put("duplicateQrCount",duplicates);out.put("officialUnavailable",officialUnavailable);out.put("results",results);return out;
 }
  private Map<String,Object> extractWithOcrService(Path file,String filename,String organization)throws Exception {
   try {
    byte[] raw=Files.readAllBytes(file);
    String boundary="----CertiCheck"+UUID.randomUUID();
    ByteArrayOutputStream body=new ByteArrayOutputStream();
    PrintStream part=new PrintStream(body,true,StandardCharsets.UTF_8);
    part.print("--"+boundary+"\r\n");
    part.print("Content-Disposition: form-data; name=\"organization\"\r\n\r\n");
    part.print(organization+"\r\n");
    part.print("--"+boundary+"\r\n");
    part.print("Content-Disposition: form-data; name=\"file\"; filename=\""+filename.replace("\"","")+"\"\r\n");
    part.print("Content-Type: application/octet-stream\r\n\r\n");
    part.flush();
    body.write(raw);
    part.print("\r\n--"+boundary+"--\r\n");
    part.flush();
    HttpRequest request=HttpRequest.newBuilder(URI.create(ocrServiceUrl.replaceAll("/+$","")+"/api/ocr/extract-and-structure"))
     .timeout(Duration.ofSeconds(120))
     .header("Content-Type","multipart/form-data; boundary="+boundary)
     .POST(HttpRequest.BodyPublishers.ofByteArray(body.toByteArray()))
     .build();
    HttpResponse<String> response=HttpClient.newHttpClient().send(request,HttpResponse.BodyHandlers.ofString());
    if(response.statusCode()>=400) throw new RuntimeException("OCR service returned HTTP "+response.statusCode()+": "+response.body());
    JsonNode root=mapper.readTree(response.body());
    Map<String,Object> out=new LinkedHashMap<>();
    out.put("text",root.path("text").asText(""));
    out.put("extraction_method",root.path("extraction_method").asText(""));
    out.put("pages",root.path("pages").isMissingNode()?List.of():mapper.convertValue(root.path("pages"),List.class));
    out.put("structured_data",root.path("structured_data").isMissingNode()?null:mapper.convertValue(root.path("structured_data"),Map.class));
    return out;
   } catch(Exception e) {
    Map<String,Object> out=new LinkedHashMap<>();
    out.put("text",extractText(file));
    out.put("extraction_method","java_fallback");
    out.put("pages",List.of());
    out.put("structured_data",null);
    out.put("service_error",e.getMessage()==null?"OCR/Gemini service unavailable":e.getMessage());
    return out;
   }
  }
  private Double confidenceFromExtracted(Map<String,Object> extracted) {
   Object pagesValue=extracted.get("pages");
   if(!(pagesValue instanceof List<?> pages)||pages.isEmpty()) return null;
   List<Double> values=new ArrayList<>();
   for(Object pageObj:pages) {
    if(pageObj instanceof Map<?,?> page) {
     Object confidence=page.get("average_confidence");
     if(confidence instanceof Number number&&number.doubleValue()>=0) values.add(number.doubleValue());
    }
   }
   if(values.isEmpty()) return null;
   return values.stream().mapToDouble(Double::doubleValue).average().orElse(0);
  }
  private String firstNonBlank(String first,String second) {
   return first!=null&&!first.isBlank()?first:second;
  }
  private void applyGeminiStructured(CertificateRecord record,Map<String,Object> structured) throws Exception {
   if(structured==null) return;
   record.setStudentName(firstNonBlank(Objects.toString(structured.get("student_name"),null),record.getStudentName()));
   record.setCourseName(firstNonBlank(Objects.toString(structured.get("course_name"),null),record.getCourseName()));
    record.setCourseId(firstNonBlank(Objects.toString(structured.get("course_id"),null),record.getCourseId()));
    record.setCourseDuration(firstNonBlank(Objects.toString(structured.get("course_duration"),null),record.getCourseDuration()));
   record.setCertificateId(firstNonBlank(Objects.toString(structured.get("certificate_id"),null),record.getCertificateId()));
   record.setCompletionDate(firstNonBlank(Objects.toString(structured.get("completion_date"),null),record.getCompletionDate()));
   record.setIssueDate(Objects.toString(structured.get("issue_date"),null));
   record.setGradeOrScore(Objects.toString(structured.get("grade_or_score"),null));
   record.setAssignmentMarks(Objects.toString(structured.get("assignment_marks"),Objects.toString(structured.get("assignmentMarks"),null)));
   record.setExaminationMarks(Objects.toString(structured.get("examination_marks"),Objects.toString(structured.get("examinationMarks"),null)));
   record.setIssuingOrganization(firstNonBlank(Objects.toString(structured.get("issuing_organization"),null),record.getOrganization()));
   record.setUncertainFields(mapper.writeValueAsString(structured.get("uncertain_fields")));
   record.setOtherDetails(mapper.writeValueAsString(structured.get("other_details")));
   record.setGeminiStructuredJson(mapper.writeValueAsString(structured));
   record.setGeminiStatus("COMPLETED");
  }
  public Map<String,Object> resultItem(CertificateRecord rec) {
   Map<String,Object> out=new LinkedHashMap<>();
   out.put("id",rec.getId());out.put("fileName",rec.getFileName());out.put("organization",rec.getOrganization());
   out.put("studentName",rec.getStudentName());out.put("courseName",rec.getCourseName());out.put("courseId",rec.getCourseId());out.put("courseDuration",rec.getCourseDuration());out.put("certificateId",rec.getCertificateId());
   out.put("gradeOrScore",rec.getGradeOrScore());out.put("completionDate",rec.getCompletionDate());
   out.put("extractedText",rec.getExtractedText());out.put("ocrConfidence",rec.getOcrConfidence());
   out.put("processingStatus",rec.getProcessingStatus());out.put("tamperingStatus",rec.getTamperingStatus());
   out.put("tamperingType",rec.getTamperingType());out.put("tamperingEvidence",rec.getTamperingEvidence());
   out.put("geminiStatus",rec.getGeminiStatus());out.put("uncertainFields",rec.getUncertainFields());
   out.put("riskScore",rec.getRiskScore());out.put("riskLevel",rec.getRiskLevel());out.put("assessment",rec.getAssessment());
   out.put("findings",parseFindings(rec.getFindingsJson()));out.put("forensicReport",parseJsonObject(rec.getTamperingEvidence()));
   out.put("errorMessage",rec.getErrorMessage());
   out.put("phase1Status",rec.getPhase1Status());
   out.put("phase2Status",rec.getPhase2Status());
   out.put("phase3Status",rec.getPhase3Status());
   out.put("phase4Status","NOT_USED");
   out.put("issueDate",rec.getIssueDate());
   out.put("assignmentMarks",rec.getAssignmentMarks());
   out.put("examinationMarks",rec.getExaminationMarks());
   out.put("issuingOrganization",rec.getIssuingOrganization());
   out.put("otherDetails",parseJsonArray(rec.getOtherDetails()));
   out.put("geminiStructuredJson",parseJsonObject(rec.getGeminiStructuredJson()));
   return out;
  }
  public List<Map<String,Object>> batchResults(String uid,String batchId) {
   List<CertificateRecord> records=repo.findByBatchIdAndOwnerUid(batchId,uid);
   List<Map<String,Object>> results=new ArrayList<>();
   for(CertificateRecord rec:records) results.add(resultItem(rec));
   return results;
  }
  public Map<String,Object> batchSummary(String uid,String batchId) {
   List<Map<String,Object>> results=batchResults(uid,batchId);
   Map<String,Object> summary=new LinkedHashMap<>();
   summary.put("totalUploaded",results.size());
   summary.put("successfullyProcessed",results.stream().filter(r->"COMPLETED".equals(r.get("processingStatus"))).count());
   summary.put("notDetected",results.stream().filter(r->"NOT_DETECTED".equals(r.get("tamperingStatus"))).count());
   summary.put("suspectedTampering",results.stream().filter(r->"SUSPECTED".equals(r.get("tamperingStatus"))).count());
   summary.put("reviewRequired",results.stream().filter(r->"REVIEW_REQUIRED".equals(r.get("tamperingStatus"))).count());
   summary.put("failed",results.stream().filter(r->"FAILED".equals(r.get("processingStatus"))).count());
   summary.put("lowRisk",results.stream().filter(r->"LOW".equals(r.get("riskLevel"))).count());
   summary.put("moderateRisk",results.stream().filter(r->"MODERATE".equals(r.get("riskLevel"))).count());
   summary.put("highRisk",results.stream().filter(r->"HIGH".equals(r.get("riskLevel"))).count());
   summary.put("criticalRisk",results.stream().filter(r->"CRITICAL".equals(r.get("riskLevel"))).count());
   return summary;
  }
  public int retryFailedBatch(String uid,String batchId) {
   int retried=0;
   for(CertificateRecord rec:repo.findByBatchIdAndOwnerUid(batchId,uid)) {
    if(!"FAILED".equals(rec.getProcessingStatus())) continue;
    Path file=resolveCertificateFile(rec);
    if(file==null) continue;
    try {
     Map<String,Object> extracted=extractWithOcrService(file,rec.getFileName(),rec.getSelectedOrganization());
     String text=Objects.toString(extracted.get("text"),"");
     Map<String,String> fields=extractFields(text);
     Map<String,Object> structured=(Map<String,Object>)extracted.get("structured_data");
     if(structured!=null) {
      fields.put("studentName",firstNonBlank(Objects.toString(structured.get("student_name"),null),fields.get("studentName")));
      fields.put("courseName",firstNonBlank(Objects.toString(structured.get("course_name"),null),fields.get("courseName")));
      fields.put("courseId",firstNonBlank(Objects.toString(structured.get("course_id"),null),fields.get("courseId")));
      fields.put("certificateId",firstNonBlank(Objects.toString(structured.get("certificate_id"),null),fields.get("certificateId")));
      fields.put("completionDate",firstNonBlank(Objects.toString(structured.get("completion_date"),null),fields.get("completionDate")));
      applyGeminiStructured(rec,structured);
     }
     rec.setExtractedText(text);rec.setStudentName(fields.get("studentName"));rec.setCourseName(fields.get("courseName"));
     rec.setCertificateId(fields.get("certificateId"));rec.setCompletionDate(fields.get("completionDate"));
     rec.setOcrConfidence(confidenceFromExtracted(extracted));
     rec.setProcessingStatus(text.isBlank()?"FAILED":"COMPLETED");
     rec.setTamperingStatus(text.isBlank()?"REVIEW_REQUIRED":"NOT_DETECTED");
     rec.setTamperingType("NOT_IDENTIFIED");rec.setFindingsJson("[]");rec.setErrorMessage(null);
     rec.setRiskScore(0);rec.setRiskLevel("LOW");rec.setAssessment(text.isBlank()?"REVIEW_REQUIRED":"PARTIALLY_VERIFIED");
     rec.setOfficialStatus("MANUAL_REVIEW_REQUIRED");
     repo.save(rec);retried++;
    } catch(Exception e) {
     rec.setProcessingStatus("FAILED");rec.setTamperingStatus("ANALYSIS_FAILED");
     rec.setErrorMessage(e.getMessage()==null?"Retry failed":e.getMessage());repo.save(rec);
    }
   }
   return retried;
  }
  private List<Object> parseFindings(String json) {
   try {
    JsonNode node=mapper.readTree(json==null?"[]":json);
    if(!node.isArray()) return List.of();
    return mapper.convertValue(node,List.class);
   } catch(Exception e) { return List.of(); }
  }
  private List<Object> parseJsonArray(String json) {
   try {JsonNode node=mapper.readTree(json==null?"[]":json);if(!node.isArray())return List.of();return mapper.convertValue(node,List.class);}
   catch(Exception e){return List.of();}
  }
  private Map<String,Object> parseJsonObject(String json) {
   try {JsonNode node=mapper.readTree(json==null?"{}":json);if(!node.isObject())return Map.of();return mapper.convertValue(node,Map.class);}
   catch(Exception e){return Map.of();}
  }
  public void processTextPhase(CertificateRecord record) {
   record.setCurrentPhase("PHASE_1_TEXT_EXTRACTION");
   record.setPhase1Status("IN_PROGRESS");
   repo.save(record);
   try {
    Path file=resolveCertificateFile(record);
    if(file==null) throw new RuntimeException("The uploaded certificate file is unavailable.");
    Map<String,Object> extracted=extractWithOcrService(file,record.getFileName(),record.getSelectedOrganization());
    String text=Objects.toString(extracted.get("text"),"");
    record.setExtractedText(text);
    record.setOcrConfidence(confidenceFromExtracted(extracted));
    Map<String,String> fields=extractFields(text);
    Map<String,Object> structured=(Map<String,Object>)extracted.get("structured_data");
    if(structured!=null) {
     fields.put("studentName",firstNonBlank(Objects.toString(structured.get("student_name"),null),fields.get("studentName")));
     fields.put("courseName",firstNonBlank(Objects.toString(structured.get("course_name"),null),fields.get("courseName")));
     fields.put("courseId",firstNonBlank(Objects.toString(structured.get("course_id"),null),fields.get("courseId")));
     fields.put("certificateId",firstNonBlank(Objects.toString(structured.get("certificate_id"),null),fields.get("certificateId")));
     fields.put("completionDate",firstNonBlank(Objects.toString(structured.get("completion_date"),null),fields.get("completionDate")));
     applyGeminiStructured(record,structured);
    } else {
     record.setGeminiStatus(extracted.get("service_error")!=null?"FAILED":"NOT_AVAILABLE");
    }
    if(structured==null) {
     record.setStudentName(firstNonBlank(record.getStudentName(),fields.get("studentName")));
     record.setCourseName(firstNonBlank(record.getCourseName(),fields.get("courseName")));
     record.setCourseId(firstNonBlank(record.getCourseId(),fields.get("courseId")));
     record.setCertificateId(firstNonBlank(record.getCertificateId(),fields.get("certificateId")));
     record.setCompletionDate(firstNonBlank(record.getCompletionDate(),fields.get("completionDate")));
     record.setGradeOrScore(firstNonBlank(record.getGradeOrScore(),fields.get("score")));
     record.setCourseDuration(firstNonBlank(record.getCourseDuration(),fields.get("courseDuration")));
     record.setIssueDate(firstNonBlank(record.getIssueDate(),fields.get("issueDate")));
     record.setAssignmentMarks(firstNonBlank(record.getAssignmentMarks(),fields.get("assignmentMarks")));
     record.setExaminationMarks(firstNonBlank(record.getExaminationMarks(),fields.get("examinationMarks")));
     if(geminiKey!=null&&!geminiKey.isBlank() && fields.values().stream().anyMatch(value->value!=null&&!value.isBlank())) {
      record.setGeminiStructuredJson(mapper.writeValueAsString(fields));
      record.setGeminiStatus("COMPLETED");
     }
    }
    record.setPhase1Status(text.isBlank()?"FAILED":"COMPLETED");
    if(text.isBlank()) record.setErrorMessage("No readable text could be extracted.");
   } catch(Exception e) {
    record.setPhase1Status("FAILED");
    record.setProcessingStatus("FAILED");
    record.setErrorMessage(e.getMessage()==null?"Text extraction failed":e.getMessage());
   }
   repo.save(record);
  }

  public void processForensicsPhase(CertificateRecord record) {
   record.setCurrentPhase("PHASE_2_DOCUMENT_ANALYSIS");
   record.setPhase2Status("IN_PROGRESS");
   repo.save(record);
   try {
    Map<String,Object> forensics=analyzeForensics(record);
    record.setTamperingEvidence(mapper.writeValueAsString(forensics));
    List<Map<String,Object>> findings=(List<Map<String,Object>>)forensics.getOrDefault("findings",List.of());
    record.setFindingsJson(mapper.writeValueAsString(findings));
    if(findings.isEmpty()) {
     record.setTamperingStatus("NOT_DETECTED");
     record.setTamperingType("No supported anomaly detected");
    } else {
     record.setTamperingStatus("SUSPECTED");
     record.setTamperingType(Objects.toString(findings.get(0).get("title"),"Review required"));
    }
    record.setPhase2Status("COMPLETED");
   } catch(Exception e) {
    record.setPhase2Status("FAILED");
    record.setTamperingStatus("ANALYSIS_FAILED");
    record.setTamperingType("Not assessed");
    record.setErrorMessage(e.getMessage()==null?"Document analysis failed":e.getMessage());
   }
   repo.save(record);
  }

  public void processRiskAssessmentPhase(CertificateRecord record) {
   record.setCurrentPhase("PHASE_3_RISK_ASSESSMENT");
   record.setPhase3Status("IN_PROGRESS");
   repo.save(record);
   try {
    if(!"COMPLETED".equals(record.getPhase1Status()) || !"COMPLETED".equals(record.getPhase2Status())) {
     record.setRiskScore(null);
     record.setRiskLevel("INCOMPLETE");
     record.setAssessment("Risk assessment incomplete because one or more required analysis stages did not complete.");
     record.setProcessingStatus("FAILED");
     record.setTamperingStatus("REVIEW_REQUIRED");
     record.setPhase3Status("FAILED");
     repo.save(record);
     return;
    }
    JsonNode original=mapper.readTree(record.getFindingsJson()==null?"[]":record.getFindingsJson());
    List<Map<String,Object>> combinedFindings=new ArrayList<>();
    if(original.isArray()) for(JsonNode item:original) {
     combinedFindings.add(mapper.convertValue(item,Map.class));
    }

    String ocr=normalize(record.getExtractedText());
    if(!ocr.isBlank()) {
     addExtractionCrossCheck(combinedFindings,"studentName",record.getStudentName(),ocr);
     addExtractionCrossCheck(combinedFindings,"courseName",record.getCourseName(),ocr);
     addExtractionCrossCheck(combinedFindings,"courseId",record.getCourseId(),ocr);
     addExtractionCrossCheck(combinedFindings,"certificateId",record.getCertificateId(),ocr);
    }

    int score=0;
    List<String> explanations=new ArrayList<>();
    for(Map<String,Object> finding:combinedFindings) {
     Object contribution=finding.get("riskContribution");
     if(contribution instanceof Number number) score+=Math.max(0,number.intValue());
     if(finding.get("title")!=null) explanations.add(Objects.toString(finding.get("title")));
    }
    score=Math.min(100,score);
    String level=score>=75?"CRITICAL":score>=50?"HIGH":score>=20?"MODERATE":"LOW";
    record.setFindingsJson(mapper.writeValueAsString(combinedFindings));
    record.setRiskScore(score);
    record.setRiskLevel(level);
    record.setAssessment(score==0
      ? "No supported anomaly was detected by the checks that could be performed. This is not proof of authenticity."
      : "Combined extraction and forensic indicators were identified: "+String.join("; ",explanations)+". Manual review is recommended.");
    record.setTamperingStatus(score>=20?"SUSPECTED":score>0?"REVIEW_REQUIRED":"NOT_DETECTED");
    record.setTamperingType(combinedFindings.isEmpty()?"No supported anomaly detected":Objects.toString(combinedFindings.get(0).get("title"),"Review required"));

    JsonNode reportNode=mapper.readTree(record.getTamperingEvidence()==null?"{}":record.getTamperingEvidence());
    ObjectNode report=reportNode.isObject()?(ObjectNode)reportNode:mapper.createObjectNode();
    ObjectNode risk=mapper.createObjectNode();
    risk.put("score",score);risk.put("classification",level);
    risk.put("scoreIsProbability",false);
    risk.put("evidenceSources","OCR/Gemini extraction cross-check and document forensic findings");
    risk.put("explanation",record.getAssessment());
    report.set("riskAssessment",risk);
    report.set("combinedFindings",mapper.valueToTree(combinedFindings));
    record.setTamperingEvidence(mapper.writeValueAsString(report));
    record.setProcessingStatus("COMPLETED");
    record.setPhase3Status("COMPLETED");
    repo.save(record);
   } catch(Exception e) {
    record.setRiskScore(null);
    record.setRiskLevel("INCOMPLETE");
    record.setAssessment("Risk assessment could not be completed.");
    record.setProcessingStatus("FAILED");
    record.setPhase3Status("FAILED");
    record.setErrorMessage(e.getMessage()==null?"Risk assessment failed":e.getMessage());
    repo.save(record);
   }
  }

  private void addExtractionCrossCheck(List<Map<String,Object>> findings,String field,String value,String normalizedOcr) {
   if(value==null||value.isBlank()) return;
   String normalizedValue=normalize(value);
   if(normalizedValue.length()<4||normalizedOcr.contains(normalizedValue)) return;
   Map<String,Object> finding=new LinkedHashMap<>();
   finding.put("id","EXTRACTION_NOT_CORROBORATED_"+field.toUpperCase(Locale.ROOT));
   finding.put("title","Gemini-extracted "+field+" could not be matched in OCR text");
   finding.put("category","EXTRACTION_CONSISTENCY");
   finding.put("severity","LOW");
   finding.put("confidence","LOW");
   finding.put("description","The structured Gemini value was not found as a normalized substring in the extracted OCR text. This may be caused by OCR reading differences and requires manual review; it does not establish tampering.");
   finding.put("evidence",Map.of("field",field,"geminiValue",value));
   finding.put("riskContribution",5);
   findings.add(finding);
  }

  public void processQrPhase(CertificateRecord record) {
   record.setCurrentPhase("PHASE_3_QR_ANALYSIS");
   record.setPhase3Status("IN_PROGRESS");
   repo.save(record);
   try {
    Path file=resolveCertificateFile(record);
    if(file==null) throw new RuntimeException("The uploaded certificate file is unavailable.");
    List<String> payloads=decodeQr(file);
    record.setQrCodeCount(payloads.size());
    if(payloads.isEmpty()) {
     record.setQrPayload(null);
     record.setQrHash(null);
     record.setQrAnalysisStatus("QR_NOT_FOUND");
     record.setQrConsistency("NOT_AVAILABLE");
    } else {
     String payload=String.join("\\n",payloads);
     record.setQrPayload(payload);
     record.setQrHash(sha256(payloads.stream().sorted().reduce("",(a,b)->a+"|"+b)));
     record.setQrAnalysisStatus("QR_FOUND_AND_DECODED");
     List<String> mismatches=new ArrayList<>();
     String qrName=credentialField(payload,"name");
     String qrCourse=credentialField(payload,"course");
     String qrId=credentialField(payload,"id");
     if(qrName!=null&&record.getStudentName()!=null&&!normalize(qrName).equals(normalize(record.getStudentName()))) mismatches.add("Student name mismatch");
     if(qrCourse!=null&&record.getCourseName()!=null&&!normalize(qrCourse).equals(normalize(record.getCourseName()))) mismatches.add("Course name mismatch");
     if(qrId!=null&&record.getCertificateId()!=null&&!normalize(qrId).equals(normalize(record.getCertificateId()))) mismatches.add("Certificate ID mismatch");
     record.setQrConsistency(mismatches.isEmpty()?"INFORMATION_MATCHES":"INFORMATION_MISMATCH");
     record.setFindingsJson(mapper.writeValueAsString(mismatches));
    }
    record.setPhase3Status("COMPLETED");
   } catch(Exception e) {
    record.setPhase3Status("FAILED");
    record.setQrAnalysisStatus("QR_DECODING_FAILED");
    record.setQrConsistency("REVIEW_REQUIRED");
    record.setErrorMessage(e.getMessage()==null?"QR analysis failed":e.getMessage());
   }
   repo.save(record);
  }

  public void processVerificationPhase(CertificateRecord record) {
   record.setCurrentPhase("PHASE_4_CERTIFICATE_VERIFICATION");
   record.setPhase4Status("IN_PROGRESS");
   repo.save(record);
   if("FAILED".equals(record.getPhase1Status())||"FAILED".equals(record.getPhase3Status())) {
    record.setPhase4Status("FAILED");
    record.setVerificationStatus("VERIFICATION_FAILED");
    record.setVerificationEvidence("Processing prerequisite failed.");
    record.setProcessingStatus("FAILED");
   } else if("NPTEL".equals(record.getSelectedOrganization())) {
    if(record.getCertificateId()!=null&&record.getCertificateId().startsWith("NPTEL")) {
     record.setVerificationStatus("UNABLE_TO_VERIFY");
     record.setVerificationEvidence("Issuer portal verification was not performed by an authorized live verification integration.");
    } else {
     record.setVerificationStatus("REVIEW_REQUIRED");
     record.setVerificationEvidence("A NPTEL certificate identifier was not available.");
    }
    record.setPhase4Status("COMPLETED");
   } else {
    record.setVerificationStatus("UNABLE_TO_VERIFY");
    record.setVerificationEvidence("Infosys Springboard live verification and trusted-signature validation were not available.");
    record.setPhase4Status("COMPLETED");
   }
   record.setProcessingStatus("COMPLETED");
   record.setAssessment(record.getVerificationStatus());
   record.setOfficialStatus(record.getVerificationStatus());
   repo.save(record);
  }

  public Map<String,Object> analyzeOcr(CertificateRecord record) {
   Map<String,Object> latest=new LinkedHashMap<>();
   latest.put("id",record.getId());
   try {
    Path file=resolveCertificateFile(record);
    if(file==null) {
     latest.put("status","FAILED");
     latest.put("errorMessage","The uploaded certificate file is no longer available.");
     return Map.of("status","FAILED","latestResult",latest);
    }
    String text=extractText(file);
    Map<String,String> fields=extractFields(text);
    latest.put("status",text==null||text.isBlank()?"FAILED":"COMPLETED");
    latest.put("extractedText",text);
    latest.put("pageCount",pdfPageCount(file));
    latest.put("certificateHeading",null);
    latest.put("studentName",firstNonBlank(record.getStudentName(),fields.get("studentName")));
    latest.put("courseName",firstNonBlank(record.getCourseName(),fields.get("courseName")));
    latest.put("issuingOrganization",firstNonBlank(record.getIssuingOrganization(),detectOrg(text)));
    latest.put("completionDate",firstNonBlank(record.getCompletionDate(),fields.get("completionDate")));
    latest.put("certificateId",firstNonBlank(record.getCertificateId(),fields.get("certificateId")));
    latest.put("registrationNumber",null);
    latest.put("duration",null);
    latest.put("score",record.getGradeOrScore());
    latest.put("issueDate",record.getIssueDate());
    latest.put("assignmentMarks",record.getAssignmentMarks());
    latest.put("examinationMarks",record.getExaminationMarks());
    latest.put("uncertainFields",record.getUncertainFields());
    latest.put("otherDetails",record.getOtherDetails());
    latest.put("extractionEngine","TESSERACT");
    latest.put("geminiStatus",record.getGeminiStatus()!=null?record.getGeminiStatus():
     geminiKey==null||geminiKey.isBlank()?"NOT_CONFIGURED":"NOT_RECORDED");
    Map<String,Object> geminiExtraction=new LinkedHashMap<>();
    geminiExtraction.put("platform",record.getIssuingOrganization()!=null?record.getIssuingOrganization():record.getOrganization());
    geminiExtraction.put("studentName",record.getStudentName());
    geminiExtraction.put("courseName",record.getCourseName());
    geminiExtraction.put("rollOrCertificateId",record.getCertificateId());
    geminiExtraction.put("scorePercentage",record.getGradeOrScore());
    geminiExtraction.put("courseDuration",null);
    geminiExtraction.put("completionDate",record.getCompletionDate());
    geminiExtraction.put("issueDate",record.getIssueDate());
    geminiExtraction.put("assignmentMarks",record.getAssignmentMarks());
    geminiExtraction.put("examinationMarks",record.getExaminationMarks());
    geminiExtraction.put("qrVerificationUrl",null);
    if(record.getGeminiStatus()!=null&&record.getGeminiStructuredJson()!=null) {
     latest.put("geminiExtraction",geminiExtraction);
    }
    latest.put("warnings",text==null||text.isBlank()?List.of("No readable text was extracted."):List.of());
    if(latest.get("status").equals("FAILED")) latest.put("errorMessage","OCR could not extract readable text from the certificate.");
    return Map.of("status",latest.get("status"),"latestResult",latest);
   } catch(Exception e) {
    org.slf4j.LoggerFactory.getLogger(VerificationService.class).error("OCR analysis failed",e);
    latest.put("status","FAILED");
    latest.put("errorMessage","OCR could not be completed: "+e.getMessage());
    latest.put("warnings",List.of("The OCR process encountered an unexpected error."));
    return Map.of("status","FAILED","latestResult",latest);
   }
  }
  public Map<String,Object> analyzeQr(CertificateRecord record) {
   Map<String,Object> latest=new LinkedHashMap<>();
   latest.put("id",record.getId());
   latest.put("detectionStatus","NOT_RECORDED");
   latest.put("verificationStatus","UNVERIFIED");
   latest.put("verificationMethod","NOT_AVAILABLE");
   latest.put("warnings",List.of());
   latest.put("qrCodes",List.of());
   latest.put("comparisons",List.of());
   latest.put("webpageComparisons",List.of());
   Path file=resolveCertificateFile(record);
   if(file!=null) {
    List<String> payloads=decodeQr(file);
    if(!payloads.isEmpty()) {
     latest.put("detectionStatus","QR_FOUND");
     latest.put("verificationStatus","QR_DECODED");
     latest.put("verificationMethod","QR_PAYLOAD");
     List<Map<String,Object>> codes=new ArrayList<>();
     for(int i=0;i<payloads.size();i++) {
      Map<String,Object> code=new LinkedHashMap<>();
      code.put("pageNumber",1);
      code.put("status","QR_DECODED");
      code.put("platform",detectOrg(payloads.get(i)));
      code.put("verificationStatus","QR_DECODED");
      code.put("verificationMethod","QR_PAYLOAD");
      code.put("decodedContent",payloads.get(i));
      code.put("destinationUrl",payloads.get(i).startsWith("http")?payloads.get(i):null);
      codes.add(code);
     }
     latest.put("qrCodes",codes);
    } else {
     latest.put("detectionStatus","QR_NOT_FOUND");
     latest.put("verificationStatus","UNVERIFIED");
    }
   } else {
    latest.put("detectionStatus","NOT_RECORDED");
    latest.put("errorMessage","The uploaded certificate file is no longer available.");
   }
   return Map.of("status","COMPLETED","latestResult",latest);
  }
  public void deleteCertificate(CertificateRecord record) {
   Path file=resolveCertificateFile(record);
   repo.delete(record);
   if(file!=null) {
    try {
     Files.deleteIfExists(file);
    } catch(Exception ignored) {}
   }
   if(record.getBatchId()!=null) {
    Path dir=Paths.get(storage,record.getBatchId());
    if(repo.findByBatchIdAndOwnerUid(record.getBatchId(),record.getOwnerUid()).isEmpty()) {
     try(java.util.stream.Stream<Path> remaining=Files.list(dir)) {
      if(remaining.findAny().isEmpty()) Files.deleteIfExists(dir);
     } catch(Exception ignored) {}
    }
   }
  }
  public Map<String,Object> analyzeForensics(CertificateRecord record) {
   Map<String,Object> out=new LinkedHashMap<>();
   List<Map<String,Object>> findings=new ArrayList<>();
   Path file=resolveCertificateFile(record);
   Map<String,Object> pdf=new LinkedHashMap<>();
   Map<String,Object> typography=new LinkedHashMap<>();
   List<String> limitations=new ArrayList<>();
   if(file==null) {
    pdf.put("status","NOT_ASSESSED");
    limitations.add("Original certificate file is unavailable.");
   } else if(file.toString().toLowerCase(Locale.ROOT).endsWith(".pdf")) {
    try(PDDocument document=Loader.loadPDF(file.toFile())) {
     pdf.put("status","ASSESSED");
     pdf.put("pageCount",document.getNumberOfPages());
     pdf.put("creator",document.getDocumentInformation().getCreator());
     pdf.put("producer",document.getDocumentInformation().getProducer());
     pdf.put("creationDate",document.getDocumentInformation().getCreationDate()==null?null:document.getDocumentInformation().getCreationDate().getTime().toInstant().toString());
     pdf.put("modificationDate",document.getDocumentInformation().getModificationDate()==null?null:document.getDocumentInformation().getModificationDate().getTime().toInstant().toString());
     Map<String,Integer> fontCounts=new LinkedHashMap<>();
     List<Double> sizes=new ArrayList<>();
     List<Map<String,Object>> runs=new ArrayList<>();
     PDFTextStripper stripper=new PDFTextStripper() {
      @Override protected void writeString(String text,List<TextPosition> positions) throws IOException {
       if(positions==null||positions.isEmpty()) return;
       String font=positions.get(0).getFont()==null?"Unknown":positions.get(0).getFont().getName();
       double size=positions.get(0).getFontSizeInPt();
       for(TextPosition position:positions) {
        String name=position.getFont()==null?"Unknown":position.getFont().getName();
        fontCounts.merge(name,1,Integer::sum);
        if(position.getFontSizeInPt()>0) sizes.add((double)position.getFontSizeInPt());
       }
       Map<String,Object> run=new LinkedHashMap<>();
       run.put("text",text);run.put("font",font);run.put("fontSize",size);
       run.put("x",positions.get(0).getXDirAdj());run.put("y",positions.get(0).getYDirAdj());
       runs.add(run);
      }
     };
     stripper.getText(document);
     typography.put("fontCharacterCounts",fontCounts);
     typography.put("textRunCount",runs.size());
     typography.put("uniqueFontCount",fontCounts.size());
     typography.put("status",runs.isEmpty()?"NOT_ASSESSED":"ASSESSED");
     String dominantFont=fontCounts.entrySet().stream().max(Map.Entry.comparingByValue()).map(Map.Entry::getKey).orElse(null);
     typography.put("dominantFont",dominantFont);
     double medianFontSize=0;
     if(!sizes.isEmpty()) {
      Collections.sort(sizes);
      medianFontSize=sizes.get(sizes.size()/2);
     }
     typography.put("medianFontSizePt",medianFontSize);
     if(record.getStudentName()!=null&&!record.getStudentName().isBlank()&&!runs.isEmpty()) {
      for(Map<String,Object> run:runs) {
       String text=Objects.toString(run.get("text"),"");
       if(text.toLowerCase(Locale.ROOT).contains(record.getStudentName().toLowerCase(Locale.ROOT))) {
        String font=Objects.toString(run.get("font"),"");
        double nameSize=((Number)run.get("fontSize")).doubleValue();
        boolean fontDiffers=dominantFont!=null&&!font.equals(dominantFont);
        boolean sizeDiffers=medianFontSize>0&&Math.abs(nameSize-medianFontSize)/medianFontSize>0.30;
        if(fontDiffers||sizeDiffers) {
         Map<String,Object> finding=new LinkedHashMap<>();
         finding.put("id","TYPOGRAPHY_NAME_VARIATION");
         finding.put("title","Student-name typography differs from the document's dominant text");
         finding.put("category","TYPOGRAPHY");
         finding.put("severity","LOW");
         finding.put("confidence","LOW");
         finding.put("description","The student-name text has a font-family or font-size difference compared with the document's dominant text. NPTEL templates may legitimately style recipient names differently; this is only a review indicator, not proof of editing.");
         Map<String,Object> evidence=new LinkedHashMap<>();
         evidence.put("nameFont",font);evidence.put("dominantFont",dominantFont);
         evidence.put("nameFontSizePt",nameSize);evidence.put("medianFontSizePt",medianFontSize);
         evidence.put("fontFamilyDiffers",fontDiffers);evidence.put("fontSizeDiffers",sizeDiffers);evidence.put("text",text);
         finding.put("evidence",evidence);
         finding.put("page",null);finding.put("riskContribution",8);
         findings.add(finding);
        }
        break;
       }
      }
     }
     if(runs.isEmpty()) limitations.add("No selectable PDF text was available for font analysis; scanned page imagery requires separate visual assessment.");
     pdf.put("incrementalRevisionMarkers","Not reliably assessed by this implementation");
     pdf.put("editorIndicators",List.of());
    } catch(Exception e) {
     pdf.put("status","FAILED");
     pdf.put("error","PDF structure could not be inspected.");
     limitations.add("PDF structural inspection failed.");
    }
   } else {
    pdf.put("status","NOT_APPLICABLE");
    pdf.put("pageCount",1);
    limitations.add("Font-family and PDF-object checks do not apply to standalone raster images.");
   }
   typography.putIfAbsent("status","NOT_ASSESSED");
   out.put("pdfStructure",pdf);
   out.put("typography",typography);
   out.put("imageAnalysis",Map.of("status","NOT_ASSESSED","reason","Automated image/photo manipulation detection is not implemented in this build; no conclusion is made."));
   out.put("findings",findings);
   out.put("analysisCoverage",Map.of(
    "pdfStructure",Objects.toString(pdf.get("status"),"NOT_ASSESSED"),
    "typography",Objects.toString(typography.get("status"),"NOT_ASSESSED"),
    "imageManipulation","NOT_ASSESSED",
    "nptelReferenceTemplate","NOT_AVAILABLE"
   ));
   limitations.add("No approved, version-specific NPTEL reference-template dataset is bundled. Template comparison is therefore not performed.");
   limitations.add("Font variation is a review indicator only; legitimate certificate templates may use multiple fonts.");
   out.put("limitations",limitations);
   return out;
  }
  public Path certificateFile(CertificateRecord record) {
   return resolveCertificateFile(record);
  }
  private Path resolveCertificateFile(CertificateRecord record) {
   if(record.getBatchId()==null) return null;
   Path dir=Paths.get(storage,record.getBatchId());
   if(!Files.isDirectory(dir)) return null;
   try(java.util.stream.Stream<Path> files=Files.list(dir)) {
    Optional<Path> exact=files.filter(p->p.getFileName().toString().endsWith("-"+record.getFileName())).findFirst();
    if(exact.isPresent()) return exact.get();
   } catch(Exception ignored){}
   return null;
  }
  private int pdfPageCount(Path file) {
   if(file==null || !file.toString().toLowerCase(Locale.ROOT).endsWith(".pdf")) return file==null?0:1;
   try(PDDocument document=Loader.loadPDF(file.toFile())) { return document.getNumberOfPages(); }
   catch(Exception ignored) { return 0; }
  }
  private String firstNonNull(String first,String second) {
    return first!=null?first:second;
  }
 private String extractText(Path p) {
  try {
   if(p.toString().toLowerCase().endsWith(".pdf")) {
    try(PDDocument d=Loader.loadPDF(p.toFile())) {
     String t=new PDFTextStripper().getText(d);
     if(t!=null&&t.trim().length()>30)return t;
     PDFRenderer renderer=new PDFRenderer(d); StringBuilder all=new StringBuilder();
     for(int i=0;i<Math.min(d.getNumberOfPages(),5);i++){Path png=Files.createTempFile("cc-ocr-",".png");ImageIO.write(renderer.renderImageWithDPI(i,250),"png",png.toFile());all.append(runTesseract(png)).append("\n");Files.deleteIfExists(png);}
     return all.toString();
    }
   }
   return runTesseract(p);
  } catch(Exception e){return "";}
 }
 private String runTesseract(Path p) {
  try { Process proc=new ProcessBuilder(tesseract,p.toString(),"stdout","-l","eng").redirectErrorStream(true).start();
   boolean done=proc.waitFor(45,java.util.concurrent.TimeUnit.SECONDS);if(!done){proc.destroyForcibly();return "";}
   return new String(proc.getInputStream().readAllBytes(),StandardCharsets.UTF_8);
  }catch(Exception e){return "";}
 }
 private List<String> decodeQr(Path p) {
  List<String> out=new ArrayList<>();
  try {
   List<BufferedImage> images=new ArrayList<>();
   if(p.toString().toLowerCase().endsWith(".pdf")) try(PDDocument d=Loader.loadPDF(p.toFile())) {
    PDFRenderer r=new PDFRenderer(d);for(int i=0;i<Math.min(d.getNumberOfPages(),5);i++)images.add(r.renderImageWithDPI(i,220));
   } else {BufferedImage img=ImageIO.read(p.toFile());if(img!=null)images.add(img);}
   for(BufferedImage img:images) try {
    BinaryBitmap bitmap=new BinaryBitmap(new HybridBinarizer(new BufferedImageLuminanceSource(img)));
    Result[] results=new GenericMultipleBarcodeReader(new MultiFormatReader()).decodeMultiple(bitmap);
    for(Result r:results)if(r!=null&&!out.contains(r.getText()))out.add(r.getText());
   } catch(Exception ignored) {
    try {Result r=new MultiFormatReader().decode(new BinaryBitmap(new HybridBinarizer(new BufferedImageLuminanceSource(img))));if(!out.contains(r.getText()))out.add(r.getText());}catch(Exception ignoredAgain){}
   }
  }catch(Exception ignored){}
  return out;
 }
 private Map<String,String> extractFields(String text) {
  Map<String,String> m=new LinkedHashMap<>();String t=text==null?"":text.replace('\r','\n');
  m.put("studentName",match(t,"(?i)(?:student\\s*name|name of the learner|awarded to|this is to certify that)\\s*[:\\-]?\\s*([A-Z][A-Za-z .'-]{2,80})"));
  m.put("courseName",match(t,"(?i)(?:course(?:\\s*name|\\s*title)?|successfully completed)\\s*[:\\-]?\\s*([A-Z0-9][A-Za-z0-9 ,&():'-]{3,120})"));
   m.put("courseId",match(t,"(?i)(?:course\\s*(?:id|code)|course\\s*number)\\s*[:\\-]?\\s*([A-Z0-9-]{3,40})"));
  m.put("certificateId",match(t,"(?i)(?:certificate\\s*(?:id|no\\.?|number)|roll\\s*no\\.?)\\s*[:\\-]?\\s*([A-Z0-9-]{6,50})"));
  m.put("completionDate",match(t,"(?i)(?:completion date|date of completion|completed on)\\s*[:\\-]?\\s*([A-Za-z0-9 ,/-]{5,40})"));
  if(geminiKey!=null&&!geminiKey.isBlank()) try {m.putAll(gemini(text));}catch(Exception ignored){}
  return m;
 }
 private Map<String,String> gemini(String text)throws Exception {
   String prompt="Extract only explicitly present NPTEL certificate fields from this OCR text. Return JSON with studentName, courseName, courseId, courseDuration, certificateId, completionDate, issueDate, organization, score, assignmentMarks, examinationMarks. Use null for missing; never guess. OCR:\\n"+text.substring(0,Math.min(text.length(),12000));
  ObjectNode req=mapper.createObjectNode();ArrayNode contents=req.putArray("contents");ObjectNode part=contents.addObject().putObject("parts").put("text",prompt);
  HttpRequest http=HttpRequest.newBuilder(URI.create("https://generativelanguage.googleapis.com/v1beta/models/"+geminiModel+":generateContent?key="+geminiKey))
   .timeout(Duration.ofSeconds(45)).header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(req))).build();
  String body=HttpClient.newHttpClient().send(http,HttpResponse.BodyHandlers.ofString()).body();
  JsonNode root=mapper.readTree(body);String raw=root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
  raw=raw.replaceAll("(?s)^```json\\s*|```$","").trim();JsonNode j=mapper.readTree(raw);
  Map<String,String> result=new HashMap<>();for(String k:List.of("studentName","courseName","courseId","courseDuration","certificateId","completionDate","issueDate","organization","score","assignmentMarks","examinationMarks"))if(j.hasNonNull(k)&&!j.get(k).asText().isBlank())result.put(k,j.get(k).asText());return result;
 }
 private String credentialField(String payload,String key) {
  if(payload==null||payload.isBlank())return null;
  try {JsonNode root=mapper.readTree(payload);String v=findValue(root,key);if(v!=null)return v;}catch(Exception ignored){}
  String lower=payload.toLowerCase();if(key.equals("name")){Matcher m=Pattern.compile("(?i)\\\"name\\\"\\s*:\\s*\\\"([^\\\"]+)\\\"").matcher(payload);if(m.find())return m.group(1);}
  return null;
 }
 private String findValue(JsonNode n,String key){if(n.isObject()){Iterator<Map.Entry<String,JsonNode>> it=n.fields();while(it.hasNext()){var e=it.next();if(e.getKey().toLowerCase().contains(key)&&e.getValue().isValueNode())return e.getValue().asText();String v=findValue(e.getValue(),key);if(v!=null)return v;}}else if(n.isArray())for(JsonNode x:n){String v=findValue(x,key);if(v!=null)return v;}return null;}
 private String match(String s,String regex){Matcher m=Pattern.compile(regex).matcher(s);return m.find()?m.group(1).trim().replaceAll("\\s+"," "):null;}
 private String detectOrg(String s){String x=s.toLowerCase();if(x.contains("nptel"))return "NPTEL";if(x.contains("infosys")||x.contains("springboard"))return "INFOSYS_SPRINGBOARD";return "UNKNOWN";}
 private String normalize(String s){return s==null?"":s.toLowerCase().replaceAll("[^a-z0-9]","");}
 private String sha256(String s)throws Exception{byte[] b=MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));return HexFormat.of().formatHex(b);}
}
