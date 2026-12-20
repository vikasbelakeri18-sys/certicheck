package com.certicheck;
import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseToken;
import java.io.FileInputStream;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
@Component
public class FirebaseIdentity {
 private final String serviceAccount;
 public FirebaseIdentity(@Value("${app.firebase.service-account:}") String p){this.serviceAccount=p;}
 public String uid(String authorization) {
  try {
   if(authorization==null || !authorization.startsWith("Bearer ")) throw new RuntimeException("Missing Firebase ID token.");
   synchronized(FirebaseIdentity.class) {
    if(FirebaseApp.getApps().isEmpty()) {
     if(serviceAccount==null || serviceAccount.isBlank()) throw new RuntimeException("Firebase Admin service account is not configured. Set FIREBASE_SERVICE_ACCOUNT.");
     try(FileInputStream in=new FileInputStream(serviceAccount)) {
      FirebaseOptions options=FirebaseOptions.builder().setCredentials(GoogleCredentials.fromStream(in)).build();
      FirebaseApp.initializeApp(options);
     }
    }
   }
   FirebaseToken token=FirebaseAuth.getInstance().verifyIdToken(authorization.substring(7));
   return token.getUid();
  } catch(Exception e){ throw new RuntimeException("Authentication failed: "+e.getMessage()); }
 }
}
