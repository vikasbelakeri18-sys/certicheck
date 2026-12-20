
package com.certicheck;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "certificate_records",
    indexes = {
        @Index(name = "idx_cert_uid", columnList = "ownerUid"),
        @Index(name = "idx_cert_qrhash", columnList = "qrHash")
    }
)
public class CertificateRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String batchId;
    private String ownerUid;
    private String fileName;
    private String organization;

    @Column(columnDefinition = "TEXT")
    private String studentName;

    @Column(columnDefinition = "TEXT")
    private String courseName;

    @Column(columnDefinition = "TEXT")
    private String courseId;

    @Column(columnDefinition = "TEXT")
    private String courseDuration;

    @Column(columnDefinition = "TEXT")
    private String certificateId;

    @Column(columnDefinition = "TEXT")
    private String completionDate;

    @Column(columnDefinition = "TEXT")
    private String extractedText;

    @Column(columnDefinition = "TEXT")
    private String gradeOrScore;

    @Column(columnDefinition = "TEXT")
    private String issueDate;

    @Column(columnDefinition = "TEXT")
    private String assignmentMarks;

    @Column(columnDefinition = "TEXT")
    private String examinationMarks;

    @Column(columnDefinition = "TEXT")
    private String issuingOrganization;

    @Column(columnDefinition = "TEXT")
    private String geminiStructuredJson;

    @Column(columnDefinition = "TEXT")
    private String otherDetails;

    @Column(columnDefinition = "TEXT")
    private String uncertainFields;

    private Double ocrConfidence;
    private String processingStatus;
    private String tamperingStatus;

    @Column(columnDefinition = "TEXT")
    private String tamperingType;

    @Column(columnDefinition = "TEXT")
    private String tamperingEvidence;

    @Column(columnDefinition = "TEXT")
    private String errorMessage;

    private String geminiStatus;
    private String selectedOrganization;

    private String currentPhase;
    private String phase1Status;
    private String phase2Status;
    private String phase3Status;
    private String phase4Status;

    private String qrAnalysisStatus;
    private Integer qrCodeCount;

    @Column(columnDefinition = "TEXT")
    private String qrConsistency;

    private String verificationStatus;

    @Column(columnDefinition = "TEXT")
    private String verificationEvidence;

    @Column(columnDefinition = "TEXT")
    private String qrPayload;

    private String qrHash;
    private Integer riskScore;
    private String riskLevel;
    private String assessment;

    @Column(columnDefinition = "TEXT")
    private String findingsJson;

    private String officialStatus;

    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long v) { id = v; }

    public String getBatchId() { return batchId; }
    public void setBatchId(String v) { batchId = v; }

    public String getOwnerUid() { return ownerUid; }
    public void setOwnerUid(String v) { ownerUid = v; }

    public String getFileName() { return fileName; }
    public void setFileName(String v) { fileName = v; }

    public String getOrganization() { return organization; }
    public void setOrganization(String v) { organization = v; }

    public String getStudentName() { return studentName; }
    public void setStudentName(String v) { studentName = v; }

    public String getCourseName() { return courseName; }
    public void setCourseName(String v) { courseName = v; }

    public String getCourseId() { return courseId; }
    public void setCourseId(String v) { courseId = v; }

    public String getCourseDuration() { return courseDuration; }
    public void setCourseDuration(String v) { courseDuration = v; }

    public String getCertificateId() { return certificateId; }
    public void setCertificateId(String v) { certificateId = v; }

    public String getCompletionDate() { return completionDate; }
    public void setCompletionDate(String v) { completionDate = v; }

    public String getExtractedText() { return extractedText; }
    public void setExtractedText(String v) { extractedText = v; }

    public String getGradeOrScore() { return gradeOrScore; }
    public void setGradeOrScore(String v) { gradeOrScore = v; }

    public String getIssueDate() { return issueDate; }
    public void setIssueDate(String v) { issueDate = v; }
    public String getAssignmentMarks() { return assignmentMarks; }
    public void setAssignmentMarks(String v) { assignmentMarks = v; }
    public String getExaminationMarks() { return examinationMarks; }
    public void setExaminationMarks(String v) { examinationMarks = v; }
    public String getIssuingOrganization() { return issuingOrganization; }
    public void setIssuingOrganization(String v) { issuingOrganization = v; }
    public String getGeminiStructuredJson() { return geminiStructuredJson; }
    public void setGeminiStructuredJson(String v) { geminiStructuredJson = v; }
    public String getOtherDetails() { return otherDetails; }
    public void setOtherDetails(String v) { otherDetails = v; }

    public String getUncertainFields() { return uncertainFields; }
    public void setUncertainFields(String v) { uncertainFields = v; }

    public Double getOcrConfidence() { return ocrConfidence; }
    public void setOcrConfidence(Double v) { ocrConfidence = v; }

    public String getProcessingStatus() { return processingStatus; }
    public void setProcessingStatus(String v) { processingStatus = v; }

    public String getTamperingStatus() { return tamperingStatus; }
    public void setTamperingStatus(String v) { tamperingStatus = v; }

    public String getTamperingType() { return tamperingType; }
    public void setTamperingType(String v) { tamperingType = v; }

    public String getTamperingEvidence() { return tamperingEvidence; }
    public void setTamperingEvidence(String v) { tamperingEvidence = v; }

    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String v) { errorMessage = v; }

    public String getGeminiStatus() { return geminiStatus; }
    public void setGeminiStatus(String v) { geminiStatus = v; }

    public String getSelectedOrganization() { return selectedOrganization; }
    public void setSelectedOrganization(String v) { selectedOrganization = v; }

    public String getCurrentPhase() { return currentPhase; }
    public void setCurrentPhase(String v) { currentPhase = v; }
    public String getPhase1Status() { return phase1Status; }
    public void setPhase1Status(String v) { phase1Status = v; }
    public String getPhase2Status() { return phase2Status; }
    public void setPhase2Status(String v) { phase2Status = v; }
    public String getPhase3Status() { return phase3Status; }
    public void setPhase3Status(String v) { phase3Status = v; }
    public String getPhase4Status() { return phase4Status; }
    public void setPhase4Status(String v) { phase4Status = v; }
    public String getQrAnalysisStatus() { return qrAnalysisStatus; }
    public void setQrAnalysisStatus(String v) { qrAnalysisStatus = v; }
    public Integer getQrCodeCount() { return qrCodeCount; }
    public void setQrCodeCount(Integer v) { qrCodeCount = v; }
    public String getQrConsistency() { return qrConsistency; }
    public void setQrConsistency(String v) { qrConsistency = v; }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String v) { verificationStatus = v; }
    public String getVerificationEvidence() { return verificationEvidence; }
    public void setVerificationEvidence(String v) { verificationEvidence = v; }

    public String getQrPayload() { return qrPayload; }
    public void setQrPayload(String v) { qrPayload = v; }

    public String getQrHash() { return qrHash; }
    public void setQrHash(String v) { qrHash = v; }

    public Integer getRiskScore() { return riskScore; }
    public void setRiskScore(Integer v) { riskScore = v; }

    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String v) { riskLevel = v; }

    public String getAssessment() { return assessment; }
    public void setAssessment(String v) { assessment = v; }

    public String getFindingsJson() { return findingsJson; }
    public void setFindingsJson(String v) { findingsJson = v; }

    public String getOfficialStatus() { return officialStatus; }
    public void setOfficialStatus(String v) { officialStatus = v; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant v) { createdAt = v; }
}
