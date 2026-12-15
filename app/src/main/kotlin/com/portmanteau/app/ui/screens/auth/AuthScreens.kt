package com.portmanteau.app.ui.screens.auth

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.portmanteau.app.BuildConfig
import com.portmanteau.app.core.AppContainer
import com.portmanteau.app.core.model.RegisterRequest
import com.portmanteau.app.core.platform.LocationHelper
import com.portmanteau.app.ui.components.SurfaceCard
import com.portmanteau.app.ui.theme.*
import kotlinx.coroutines.launch

@Composable
fun LoginScreen(
  container: AppContainer,
  onLoginSuccess: () -> Unit,
  onNavigateRegister: () -> Unit,
  onNavigateForgotPassword: (String) -> Unit,
  onShowMessage: (String) -> Unit
) {
  val scope = rememberCoroutineScope()
  val apiBaseUrl by container.sessionManager.apiBaseUrl.collectAsState()

  var email by remember { mutableStateOf("") }
  var password by remember { mutableStateOf("") }
  var showPassword by remember { mutableStateOf(false) }
  var loading by remember { mutableStateOf(false) }
  var showServerDialog by remember { mutableStateOf(false) }

  Column(
    modifier = Modifier
      .fillMaxSize()
      .background(MaterialTheme.colorScheme.background)
      .verticalScroll(rememberScrollState())
      .imePadding()
  ) {
    // Brand Hero Header
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .background(Brush.linearGradient(listOf(Brand600, Brand700, Brand900)))
        .statusBarsPadding()
        .padding(horizontal = 24.dp, vertical = 28.dp)
    ) {
      Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Box(
              contentAlignment = Alignment.Center,
              modifier = Modifier
                .size(40.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(Color.White.copy(alpha = 0.2f))
            ) {
              Text("P", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp)
            }
            Text("Portmanteau", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp)
          }
          TextButton(
            onClick = { showServerDialog = true },
            colors = ButtonDefaults.textButtonColors(contentColor = Color.White)
          ) {
            Icon(Icons.Outlined.Dns, contentDescription = "Server", modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(4.dp))
            Text("Server", fontSize = 12.sp)
          }
        }
        Text(
          text = "\"where Brand meet Creators\"",
          color = Brand100,
          fontWeight = FontWeight.Bold,
          fontSize = 15.sp
        )
        Text(
          text = "Discover vetted influencers & freelance specialists, launch ambassador campaigns, and collaborate in real-time rooms.",
          color = Color.White.copy(alpha = 0.85f),
          fontSize = 12.sp,
          lineHeight = 17.sp
        )
      }
    }

    Column(
      modifier = Modifier
        .fillMaxWidth()
        .padding(20.dp),
      verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
      SurfaceCard(contentPadding = 20.dp) {
        Text("Welcome back", style = MaterialTheme.typography.headlineMedium)
        Text(
          "Sign in to your Portmanteau workspace",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(Modifier.height(16.dp))

        OutlinedTextField(
          value = email,
          onValueChange = { email = it },
          label = { Text("Email Address") },
          placeholder = { Text("you@company.com") },
          singleLine = true,
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
          shape = RoundedCornerShape(14.dp),
          modifier = Modifier.fillMaxWidth()
        )
        Spacer(Modifier.height(12.dp))

        OutlinedTextField(
          value = password,
          onValueChange = { password = it },
          label = { Text("Password") },
          placeholder = { Text("Enter your password") },
          singleLine = true,
          visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
          trailingIcon = {
            IconButton(onClick = { showPassword = !showPassword }) {
              Icon(
                imageVector = if (showPassword) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility,
                contentDescription = if (showPassword) "Hide password" else "Show password"
              )
            }
          },
          shape = RoundedCornerShape(14.dp),
          modifier = Modifier.fillMaxWidth()
        )

        Box(modifier = Modifier.fillMaxWidth(), contentAlignment = Alignment.CenterEnd) {
          TextButton(onClick = { onNavigateForgotPassword(email.trim()) }) {
            Text("Forgot password?", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
          }
        }

        Button(
          onClick = {
            if (email.isBlank() || password.length < 6) {
              onShowMessage("Enter a valid email and password (min 6 characters).")
              return@Button
            }
            loading = true
            scope.launch {
              container.authRepository.login(email, password)
                .onSuccess { user ->
                  loading = false
                  onShowMessage("Welcome back, ${user.fullName}!")
                  onLoginSuccess()
                }
                .onFailure { err ->
                  loading = false
                  onShowMessage(err.message ?: "Sign in failed.")
                }
            }
          },
          enabled = !loading,
          shape = RoundedCornerShape(14.dp),
          modifier = Modifier
            .fillMaxWidth()
            .height(50.dp)
        ) {
          if (loading) {
            CircularProgressIndicator(modifier = Modifier.size(18.dp), color = Color.White, strokeWidth = 2.dp)
            Spacer(Modifier.width(8.dp))
            Text("Signing in...")
          } else {
            Text("Sign In", fontWeight = FontWeight.Bold)
          }
        }

        Spacer(Modifier.height(10.dp))
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.Center,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text("New to Portmanteau?", style = MaterialTheme.typography.bodySmall)
          TextButton(onClick = onNavigateRegister) {
            Text("Create an account", fontWeight = FontWeight.Bold, fontSize = 13.sp)
          }
        }
      }

      // Quick Demo Fill matching web login.component.ts
      SurfaceCard(contentPadding = 16.dp) {
        Text(
          "QUICK DEMO ACCOUNTS (DEV SEED)",
          style = MaterialTheme.typography.labelSmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(Modifier.height(10.dp))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          DemoFillChip("Org", "Lumina Audio", Modifier.weight(1f)) {
            email = "brand@luminaaudio.dev"; password = "Password123!"
          }
          DemoFillChip("Influencer", "Maya Lin", Modifier.weight(1f)) {
            email = "maya@creatorstudio.dev"; password = "Password123!"
          }
        }
        Spacer(Modifier.height(8.dp))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          DemoFillChip("Freelancer", "Alex Rivera", Modifier.weight(1f)) {
            email = "alex@motioncraft.dev"; password = "Password123!"
          }
          DemoFillChip("Admin", "Operations", Modifier.weight(1f)) {
            email = "admin@adbridge.dev"; password = "Password123!"
          }
        }
      }
    }
  }

  if (showServerDialog) {
    ServerUrlDialog(
      currentUrl = apiBaseUrl,
      onDismiss = { showServerDialog = false },
      onSave = { newUrl ->
        container.sessionManager.setServerBaseUrl(newUrl)
        showServerDialog = false
        onShowMessage("Server URL updated.")
      }
    )
  }
}

@Composable
private fun DemoFillChip(role: String, name: String, modifier: Modifier, onClick: () -> Unit) {
  OutlinedCard(
    onClick = onClick,
    modifier = modifier,
    shape = RoundedCornerShape(12.dp)
  ) {
    Column(modifier = Modifier.padding(10.dp)) {
      Text(role, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = MaterialTheme.colorScheme.primary)
      Text(name, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RegisterScreen(
  container: AppContainer,
  onRegisterSuccess: () -> Unit,
  onBack: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()

  var role by remember { mutableStateOf("influencer") }
  var fullName by remember { mutableStateOf("") }
  var email by remember { mutableStateOf("") }
  var password by remember { mutableStateOf("") }
  var showPassword by remember { mutableStateOf(false) }
  var organizationName by remember { mutableStateOf("") }
  var industry by remember { mutableStateOf("Consumer Tech") }
  var headline by remember { mutableStateOf("") }
  var location by remember { mutableStateOf("") }
  var loading by remember { mutableStateOf(false) }

  val locationLauncher = rememberLauncherForActivityResult(
    ActivityResultContracts.RequestMultiplePermissions()
  ) { grants ->
    if (grants.values.any { it }) {
      scope.launch {
        LocationHelper.fetchCurrentCityCountry(context)
          .onSuccess { location = it }
          .onFailure { onShowMessage(it.message ?: "Location lookup failed.") }
      }
    }
  }

  Scaffold(
    topBar = {
      TopAppBar(
        title = { Text("Create Account", fontWeight = FontWeight.Bold) },
        navigationIcon = {
          IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
          }
        }
      )
    }
  ) { padding ->
    Column(
      modifier = Modifier
        .fillMaxSize()
        .padding(padding)
        .verticalScroll(rememberScrollState())
        .imePadding()
        .padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
      Text("Choose your role", style = MaterialTheme.typography.titleSmall)
      Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        listOf(
          Triple("organization", "Organization", Icons.Outlined.Business),
          Triple("influencer", "Influencer", Icons.Outlined.Campaign),
          Triple("freelancer", "Freelancer", Icons.Outlined.DesignServices)
        ).forEach { (key, title, icon) ->
          val selected = role == key
          Surface(
            shape = RoundedCornerShape(14.dp),
            color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface,
            border = BorderStroke(
              1.5.dp,
              if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline
            ),
            modifier = Modifier
              .weight(1f)
              .clickable { role = key }
          ) {
            Column(
              modifier = Modifier.padding(12.dp),
              horizontalAlignment = Alignment.CenterHorizontally,
              verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
              Icon(icon, contentDescription = null, tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant)
              Text(title, fontSize = 12.sp, fontWeight = FontWeight.Bold)
            }
          }
        }
      }

      SurfaceCard(contentPadding = 18.dp) {
        OutlinedTextField(
          value = fullName,
          onValueChange = { fullName = it },
          label = { Text("Full Name") },
          singleLine = true,
          shape = RoundedCornerShape(14.dp),
          modifier = Modifier.fillMaxWidth()
        )
        Spacer(Modifier.height(12.dp))
        OutlinedTextField(
          value = email,
          onValueChange = { email = it },
          label = { Text("Email Address") },
          singleLine = true,
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
          shape = RoundedCornerShape(14.dp),
          modifier = Modifier.fillMaxWidth()
        )
        Spacer(Modifier.height(12.dp))
        OutlinedTextField(
          value = password,
          onValueChange = { password = it },
          label = { Text("Password (min 6 chars)") },
          singleLine = true,
          visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
          trailingIcon = {
            IconButton(onClick = { showPassword = !showPassword }) {
              Icon(
                if (showPassword) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility,
                contentDescription = "Toggle password"
              )
            }
          },
          shape = RoundedCornerShape(14.dp),
          modifier = Modifier.fillMaxWidth()
        )
        Spacer(Modifier.height(12.dp))

        if (role == "organization") {
          OutlinedTextField(
            value = organizationName,
            onValueChange = { organizationName = it },
            label = { Text("Organization / Brand Name") },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth()
          )
          Spacer(Modifier.height(12.dp))
          OutlinedTextField(
            value = industry,
            onValueChange = { industry = it },
            label = { Text("Industry") },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth()
          )
        } else {
          OutlinedTextField(
            value = headline,
            onValueChange = { headline = it },
            label = { Text("Professional Headline") },
            placeholder = { Text("e.g. Tech Reviewer & Short-Form Creator") },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth()
          )
          Spacer(Modifier.height(12.dp))
          OutlinedTextField(
            value = location,
            onValueChange = { location = it },
            label = { Text("Location") },
            placeholder = { Text("City, Country") },
            singleLine = true,
            trailingIcon = {
              IconButton(onClick = {
                val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                val coarse = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
                if (fine || coarse) {
                  scope.launch {
                    LocationHelper.fetchCurrentCityCountry(context)
                      .onSuccess { location = it }
                      .onFailure { onShowMessage(it.message ?: "Location error.") }
                  }
                } else {
                  locationLauncher.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
                }
              }) {
                Icon(Icons.Outlined.MyLocation, contentDescription = "Use GPS Location")
              }
            },
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth()
          )
        }

        Spacer(Modifier.height(18.dp))
        Button(
          onClick = {
            if (fullName.trim().length < 2 || email.isBlank() || password.length < 6) {
              onShowMessage("Please fill in your name, email, and a password of at least 6 characters.")
              return@Button
            }
            loading = true
            scope.launch {
              val req = RegisterRequest(
                email = email.trim(),
                password = password,
                fullName = fullName.trim(),
                role = role,
                organizationName = organizationName.trim().takeIf { role == "organization" && it.isNotEmpty() },
                industry = industry.trim().takeIf { role == "organization" && it.isNotEmpty() },
                headline = headline.trim().takeIf { role != "organization" && it.isNotEmpty() },
                location = location.trim().takeIf { it.isNotEmpty() }
              )
              container.authRepository.register(req)
                .onSuccess { res ->
                  loading = false
                  onShowMessage("Welcome to Portmanteau, ${res.user?.fullName ?: fullName}!")
                  onRegisterSuccess()
                }
                .onFailure { err ->
                  loading = false
                  onShowMessage(err.message ?: "Registration failed.")
                }
            }
          },
          enabled = !loading,
          shape = RoundedCornerShape(14.dp),
          modifier = Modifier
            .fillMaxWidth()
            .height(50.dp)
        ) {
          if (loading) {
            CircularProgressIndicator(modifier = Modifier.size(18.dp), color = Color.White, strokeWidth = 2.dp)
            Spacer(Modifier.width(8.dp))
          }
          Text(if (loading) "Creating account..." else "Create Account", fontWeight = FontWeight.Bold)
        }
      }
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ForgotPasswordScreen(
  initialEmail: String = "",
  container: AppContainer,
  onBack: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val scope = rememberCoroutineScope()
  var email by remember { mutableStateOf(initialEmail) }
  var tokenInput by remember { mutableStateOf("") }
  var newPassword by remember { mutableStateOf("") }
  var showPassword by remember { mutableStateOf(false) }
  var previewToken by remember { mutableStateOf("") }
  var stepTwo by remember { mutableStateOf(false) }
  var loading by remember { mutableStateOf(false) }
  var statusMessage by remember { mutableStateOf<String?>(null) }
  var isError by remember { mutableStateOf(false) }

  Scaffold(
    topBar = {
      TopAppBar(
        title = { Text("Password Recovery", fontWeight = FontWeight.Bold) },
        navigationIcon = {
          IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
          }
        }
      )
    }
  ) { padding ->
    Column(
      modifier = Modifier
        .fillMaxSize()
        .padding(padding)
        .verticalScroll(rememberScrollState())
        .imePadding()
        .padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
      SurfaceCard(contentPadding = 20.dp) {
        statusMessage?.let { msg ->
          Surface(
            color = if (isError) MaterialTheme.colorScheme.errorContainer else Amber50,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
          ) {
            Text(
              text = msg,
              fontSize = 12.sp,
              color = if (isError) MaterialTheme.colorScheme.onErrorContainer else Amber800,
              modifier = Modifier.padding(12.dp)
            )
          }
          Spacer(Modifier.height(12.dp))
        }

        if (!stepTwo) {
          Text("Request a reset token", style = MaterialTheme.typography.titleMedium)
          Spacer(Modifier.height(10.dp))
          OutlinedTextField(
            value = email,
            onValueChange = {
              email = it
              if (isError) statusMessage = null
            },
            label = { Text("Account Email") },
            placeholder = { Text("you@company.com") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth()
          )
          Spacer(Modifier.height(14.dp))
          Button(
            onClick = {
              val trimmedEmail = email.trim()
              if (trimmedEmail.isEmpty() || !trimmedEmail.contains("@")) {
                isError = true
                statusMessage = "Please enter a valid account email address."
                onShowMessage(statusMessage!!)
                return@Button
              }
              loading = true
              statusMessage = null
              scope.launch {
                container.authRepository.forgotPassword(trimmedEmail)
                  .onSuccess { res ->
                    loading = false
                    val token = res.resetTokenPreview.orEmpty().trim()
                    previewToken = token
                    if (token.isNotEmpty()) {
                      tokenInput = token
                      stepTwo = true
                      isError = false
                      statusMessage = res.message ?: "Reset token generated. Enter your new password below."
                      onShowMessage(statusMessage!!)
                    } else if (res.emailSent) {
                      tokenInput = ""
                      stepTwo = true
                      isError = false
                      statusMessage = res.message ?: "Password reset instructions have been sent to your email. Enter the token from your inbox below."
                      onShowMessage(statusMessage!!)
                    } else {
                      isError = true
                      statusMessage = "No reset token was returned for that email. Verify the email is registered, or enter a token manually below."
                      onShowMessage(res.message ?: statusMessage!!)
                    }
                  }
                  .onFailure { err ->
                    loading = false
                    isError = true
                    statusMessage = err.message ?: "Could not process request."
                    onShowMessage(statusMessage!!)
                  }
              }
            },
            enabled = !loading,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth()
          ) {
            Text(if (loading) "Sending..." else "Send Reset Token")
          }
          TextButton(
            onClick = {
              statusMessage = null
              stepTwo = true
            },
            modifier = Modifier.align(Alignment.End)
          ) {
            Text("Already have a reset token?")
          }
        } else {
          if (previewToken.isNotEmpty()) {
            Surface(
              color = Amber50,
              shape = RoundedCornerShape(12.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              Column(modifier = Modifier.padding(12.dp)) {
                Text("Dev Reset Token Preview:", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = Amber800)
                Text(previewToken, fontSize = 11.sp, color = Amber800)
              }
            }
            Spacer(Modifier.height(12.dp))
          }
          OutlinedTextField(
            value = tokenInput,
            onValueChange = { tokenInput = it },
            label = { Text("Reset Token") },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth()
          )
          Spacer(Modifier.height(12.dp))
          OutlinedTextField(
            value = newPassword,
            onValueChange = { newPassword = it },
            label = { Text("New Password (min 6 chars)") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
            visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
            trailingIcon = {
              IconButton(onClick = { showPassword = !showPassword }) {
                Icon(
                  imageVector = if (showPassword) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility,
                  contentDescription = if (showPassword) "Hide password" else "Show password"
                )
              }
            },
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth()
          )
          Spacer(Modifier.height(14.dp))
          Button(
            onClick = {
              val trimmedToken = tokenInput.trim()
              if (trimmedToken.isEmpty() || newPassword.length < 6) {
                isError = true
                statusMessage = "Enter the reset token and a new password (min 6 characters)."
                onShowMessage(statusMessage!!)
                return@Button
              }
              loading = true
              statusMessage = null
              scope.launch {
                container.authRepository.resetPassword(trimmedToken, newPassword)
                  .onSuccess { res ->
                    loading = false
                    onShowMessage(res.message ?: "Password updated!")
                    onBack()
                  }
                  .onFailure { err ->
                    loading = false
                    isError = true
                    statusMessage = err.message ?: "Reset failed."
                    onShowMessage(statusMessage!!)
                  }
              }
            },
            enabled = !loading,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth()
          ) {
            Text(if (loading) "Updating..." else "Update Password")
          }
          TextButton(
            onClick = {
              stepTwo = false
              statusMessage = null
              isError = false
            },
            modifier = Modifier.align(Alignment.End)
          ) {
            Text("Use a different email")
          }
        }
      }
    }
  }
}

@Composable
fun ServerUrlDialog(
  currentUrl: String,
  onDismiss: () -> Unit,
  onSave: (String) -> Unit
) {
  var customUrl by remember { mutableStateOf(currentUrl) }

  AlertDialog(
    onDismissRequest = onDismiss,
    title = { Text("Backend Server URL", fontWeight = FontWeight.Bold) },
    text = {
      Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(
          "Choose which Portmanteau backend API to connect to:",
          style = MaterialTheme.typography.bodySmall
        )
        OutlinedButton(
          onClick = { customUrl = BuildConfig.DEFAULT_API_URL },
          modifier = Modifier.fillMaxWidth()
        ) {
          Text("Production (Render Cloud)", fontSize = 12.sp)
        }
        OutlinedButton(
          onClick = { customUrl = BuildConfig.EMULATOR_API_URL },
          modifier = Modifier.fillMaxWidth()
        ) {
          Text("Local Emulator (10.0.2.2:5000)", fontSize = 12.sp)
        }
        OutlinedTextField(
          value = customUrl,
          onValueChange = { customUrl = it },
          label = { Text("Custom API Base URL") },
          singleLine = true,
          shape = RoundedCornerShape(12.dp),
          modifier = Modifier.fillMaxWidth()
        )
      }
    },
    confirmButton = {
      Button(onClick = { onSave(customUrl) }) { Text("Apply") }
    },
    dismissButton = {
      TextButton(onClick = onDismiss) { Text("Cancel") }
    }
  )
}
