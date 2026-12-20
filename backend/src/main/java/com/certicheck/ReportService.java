package com.certicheck;

import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.*;
import org.springframework.stereotype.Service;

@Service
public class ReportService {
 private final ObjectMapper mapper=new ObjectMapper();
 public byte[] xlsx(List<CertificateRecord> rows) throws Exception {
  try(XSSFWorkbook workbook=new XSSFWorkbook(); ByteArrayOutputStream output=new ByteArrayOutputStream()) {
   XSSFCellStyle headerStyle=workbook.createCellStyle();
   headerStyle.setFillForegroundColor(new XSSFColor(new java.awt.Color(49,70,120),null));
   headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
   headerStyle.setAlignment(HorizontalAlignment.CENTER);
   Font headerFont=workbook.createFont(); headerFont.setBold(true); headerFont.setColor(IndexedColors.WHITE.getIndex());
   headerStyle.setFont(headerFont);
   XSSFSheet results=workbook.createSheet("Certificate Results");
   String[] headings={"Sl. No.","Filename","Student Name","Course ID","Certificate ID / Roll No.","Course Name","Course Duration","Obtained Marks","Completion Date","Issue Date","Assignment Marks","Examination Marks","Risk Score","Risk Classification","Tampering Status","Tampering Findings","Gemini Status","Processing Status","Assessment"};
   XSSFRow header=results.createRow(0);
   for(int i=0;i<headings.length;i++){XSSFCell c=header.createCell(i);c.setCellValue(headings[i]);c.setCellStyle(headerStyle);results.setColumnWidth(i,Math.min(12000,Math.max(4200,headings[i].length()*420)));}
   int rowIndex=1,serial=1;
   XSSFSheet details=workbook.createSheet("Gemini Extracted Data");
   String[] detailHead={"Certificate Filename","Student Name","Course Name","Course ID","Course Duration","Certificate ID","Grade / Score","Completion Date","Issue Date","Assignment Marks","Examination Marks","Issuing Organization","Other Details","Uncertain Fields","Raw Gemini JSON"};
   XSSFRow dh=details.createRow(0);
   for(int i=0;i<detailHead.length;i++){XSSFCell c=dh.createCell(i);c.setCellValue(detailHead[i]);c.setCellStyle(headerStyle);details.setColumnWidth(i,8500);}
   XSSFSheet findings=workbook.createSheet("Forensic Findings");
   String[] findingHead={"Certificate Filename","Finding ID","Category","Finding","Severity","Confidence","Evidence","Risk Contribution"};
   XSSFRow fh=findings.createRow(0);
   for(int i=0;i<findingHead.length;i++){XSSFCell c=fh.createCell(i);c.setCellValue(findingHead[i]);c.setCellStyle(headerStyle);findings.setColumnWidth(i,9000);}
   int detailRow=1, findingRow=1;
   for(CertificateRecord r:rows) {
    XSSFRow row=results.createRow(rowIndex++);
    String[] values={String.valueOf(serial++),v(r.getFileName()),v(r.getStudentName()),v(r.getCourseId()),v(r.getCertificateId()),v(r.getCourseName()),v(r.getCourseDuration()),v(r.getGradeOrScore()),v(r.getCompletionDate()),v(r.getIssueDate()),v(r.getAssignmentMarks()),v(r.getExaminationMarks()),r.getRiskScore()==null?"Not calculated":String.valueOf(r.getRiskScore()),v(r.getRiskLevel()),v(r.getTamperingStatus()),v(r.getTamperingType()),v(r.getGeminiStatus()),v(r.getProcessingStatus()),v(r.getAssessment())};
    for(int i=0;i<values.length;i++)row.createCell(i).setCellValue(cell(values[i]));
    XSSFRow dr=details.createRow(detailRow++);
    String[] dv={v(r.getFileName()),v(r.getStudentName()),v(r.getCourseName()),v(r.getCourseId()),v(r.getCourseDuration()),v(r.getCertificateId()),v(r.getGradeOrScore()),v(r.getCompletionDate()),v(r.getIssueDate()),v(r.getAssignmentMarks()),v(r.getExaminationMarks()),v(r.getIssuingOrganization()),v(r.getOtherDetails()),v(r.getUncertainFields()),v(r.getGeminiStructuredJson())};
    for(int i=0;i<dv.length;i++)dr.createCell(i).setCellValue(cell(dv[i]));
    try {
     JsonNode list=mapper.readTree(r.getFindingsJson()==null?"[]":r.getFindingsJson());
     if(list.isArray() && list.size() > 0) {
      for(JsonNode finding:list) {
       XSSFRow fr=findings.createRow(findingRow++);
       fr.createCell(0).setCellValue(cell(v(r.getFileName())));
       fr.createCell(1).setCellValue(cell(finding.path("id").asText("")));
       fr.createCell(2).setCellValue(cell(finding.path("category").asText("")));
       fr.createCell(3).setCellValue(cell(finding.path("title").asText("")));
       fr.createCell(4).setCellValue(cell(finding.path("severity").asText("")));
       fr.createCell(5).setCellValue(cell(finding.path("confidence").asText("")));
       fr.createCell(6).setCellValue(cell(finding.path("evidence").toString()));
       fr.createCell(7).setCellValue(finding.path("riskContribution").asInt(0));
      }
     } else {
      XSSFRow fr=findings.createRow(findingRow++);
      fr.createCell(0).setCellValue(cell(v(r.getFileName())));
      fr.createCell(3).setCellValue("No findings recorded");
     }
    } catch(Exception ignored) {
     XSSFRow fr=findings.createRow(findingRow++);
     fr.createCell(0).setCellValue(cell(v(r.getFileName())));
     fr.createCell(3).setCellValue("Findings could not be parsed");
     fr.createCell(6).setCellValue(cell(v(r.getTamperingEvidence())));
    }
   }
   results.createFreezePane(0,1); details.createFreezePane(0,1); findings.createFreezePane(0,1);
   XSSFSheet summary=workbook.createSheet("Batch Summary");
   summary.createRow(0).createCell(0).setCellValue("CertiCheck NPTEL Screening Summary");
   summary.createRow(1).createCell(0).setCellValue("Generated (UTC): "+DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss").withZone(ZoneOffset.UTC).format(Instant.now()));
   summary.createRow(3).createCell(0).setCellValue("Total certificates");
   summary.getRow(3).createCell(1).setCellValue(rows.size());
   summary.createRow(4).createCell(0).setCellValue("Completed");
   summary.getRow(4).createCell(1).setCellValue(rows.stream().filter(r->"COMPLETED".equals(r.getProcessingStatus())).count());
   summary.createRow(5).createCell(0).setCellValue("Failed / Incomplete");
   summary.getRow(5).createCell(1).setCellValue(rows.stream().filter(r->!"COMPLETED".equals(r.getProcessingStatus())).count());
   summary.autoSizeColumn(0);summary.autoSizeColumn(1);
   workbook.write(output); return output.toByteArray();
  }
 }
 private String v(String value){return value==null||value.isBlank()?"Not available":value;}
 private String cell(String value){if(value==null)return "Not available";return value.length()>32767?value.substring(0,32760)+"...[truncated]":value;}
}
