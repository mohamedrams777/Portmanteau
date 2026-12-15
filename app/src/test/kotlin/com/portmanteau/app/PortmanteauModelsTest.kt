package com.portmanteau.app

import com.portmanteau.app.core.model.*
import com.portmanteau.app.core.network.NetworkModule
import com.portmanteau.app.core.storage.SessionManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PortmanteauModelsTest {

  @Test
  fun normalizeApiUrl_handlesTrailingSlashAndApiSuffix() {
    assertEquals(
      "https://portmanteau-1.onrender.com/api/",
      SessionManager.normalizeApiUrl("https://portmanteau-1.onrender.com")
    )
    assertEquals(
      "http://10.0.2.2:5000/api/",
      SessionManager.normalizeApiUrl("http://10.0.2.2:5000/api/")
    )
    assertEquals(
      "http://10.0.2.2:5000",
      SessionManager.deriveSocketUrl("http://10.0.2.2:5000/api/")
    )
  }

  @Test
  fun flexibleIdSerializer_acceptsStringAndPopulatedObject() {
    val rawCollab = """
      {
        "_id": "col1",
        "application": {"_id": "app99", "status": "Accepted"},
        "title": "Launch Video",
        "status": "active",
        "conversation": "conv123"
      }
    """.trimIndent()
    val col = NetworkModule.json.decodeFromString(Collaboration.serializer(), rawCollab)
    assertEquals("app99", col.application)
    assertEquals("conv123", col.conversation)
  }

  @Test
  fun authResponse_parsesPopulatedUser() {
    val raw = """
      {
        "success": true,
        "token": "jwt-123",
        "user": {
          "_id": "u1",
          "email": "maya@creatorstudio.dev",
          "role": "influencer",
          "fullName": "Maya Lin",
          "isVerified": true,
          "followersCount": 12
        }
      }
    """.trimIndent()
    val parsed = NetworkModule.json.decodeFromString(AuthResponse.serializer(), raw)
    assertTrue(parsed.success)
    assertEquals("jwt-123", parsed.token)
    assertEquals("Maya Lin", parsed.user?.fullName)
    assertEquals(12, parsed.user?.followersCount)
  }

  @Test
  fun tokenActionResponse_parsesEmailSentAndPreview() {
    val raw = """
      {
        "success": true,
        "emailSent": true,
        "message": "Password reset instructions have been sent to your email."
      }
    """.trimIndent()
    val parsed = NetworkModule.json.decodeFromString(TokenActionResponse.serializer(), raw)
    assertTrue(parsed.success)
    assertTrue(parsed.emailSent)
    assertEquals("Password reset instructions have been sent to your email.", parsed.message)
    assertEquals(null, parsed.resetTokenPreview)
  }
}
