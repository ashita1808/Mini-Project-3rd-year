package com.carebridge.ai.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.carebridge.ai.R
import com.carebridge.ai.data.api.CareBridgeApiClient
import com.carebridge.ai.data.model.CheckInCreateRequest
import com.carebridge.ai.databinding.ActivityCheckinBinding
import com.carebridge.ai.util.RiskEvaluation
import com.carebridge.ai.util.RiskEvaluator
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.launch
import java.util.Locale

class CheckInActivity : AppCompatActivity(), TextToSpeech.OnInitListener {

    private lateinit var binding: ActivityCheckinBinding
    private var speechRecognizer: SpeechRecognizer? = null
    private var textToSpeech: TextToSpeech? = null
    private var isListening = false
    private var ttsReady = false

    private val recordAudioPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { isGranted ->
        if (isGranted) {
            startSpeechRecognition()
        } else {
            Toast.makeText(this, "Microphone permission is required for voice agent", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityCheckinBinding.inflate(layoutInflater)
        setContentView(binding.root)

        setupToolbar()
        initTextToSpeech()
        initSpeechRecognizer()
        setupFormListeners()
        updateLiveRiskAssessment()
    }

    override fun onDestroy() {
        speechRecognizer?.destroy()
        textToSpeech?.stop()
        textToSpeech?.shutdown()
        super.onDestroy()
    }

    private fun setupToolbar() {
        binding.toolbar.setNavigationOnClickListener {
            finish()
        }
    }

    private fun initTextToSpeech() {
        textToSpeech = TextToSpeech(this, this)
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            val result = textToSpeech?.setLanguage(Locale.US)
            ttsReady = (result != TextToSpeech.LANG_MISSING_DATA && result != TextToSpeech.LANG_NOT_SUPPORTED)
            if (ttsReady && binding.switchVoiceSpeech.isChecked) {
                speakText("Hello! This is CareBridge AI. How is your recovery and pain level today?")
            }
        }
    }

    private fun speakText(text: String) {
        if (ttsReady && binding.switchVoiceSpeech.isChecked) {
            textToSpeech?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "CareBridgeTTS")
        }
    }

    private fun initSpeechRecognizer() {
        if (SpeechRecognizer.isRecognitionAvailable(this)) {
            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this)
            speechRecognizer?.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    isListening = true
                    binding.tvVoiceStatus.text = getString(R.string.voice_listening)
                    binding.fabVoiceRecord.setImageResource(R.drawable.ic_check)
                }

                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}

                override fun onEndOfSpeech() {
                    isListening = false
                    binding.tvVoiceStatus.text = getString(R.string.voice_ready)
                    binding.fabVoiceRecord.setImageResource(R.drawable.ic_mic)
                }

                override fun onError(error: Int) {
                    isListening = false
                    binding.tvVoiceStatus.text = "Voice error ($error). Tap mic to retry."
                    binding.fabVoiceRecord.setImageResource(R.drawable.ic_mic)
                }

                override fun onResults(results: Bundle?) {
                    val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    if (!matches.isNullOrEmpty()) {
                        val spokenText = matches[0]
                        val existingText = binding.etSymptomsNotes.text?.toString() ?: ""
                        val combined = if (existingText.isNotBlank()) "$existingText. $spokenText" else spokenText
                        binding.etSymptomsNotes.setText(combined)
                        Toast.makeText(this@CheckInActivity, "Voice captured!", Toast.LENGTH_SHORT).show()
                        detectKeywords(spokenText)
                    }
                    isListening = false
                    binding.tvVoiceStatus.text = getString(R.string.voice_ready)
                    binding.fabVoiceRecord.setImageResource(R.drawable.ic_mic)
                }

                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
        }
    }

    private fun detectKeywords(spokenText: String) {
        val lower = spokenText.lowercase()
        if (lower.contains("fever") || lower.contains("hot") || lower.contains("temperature")) {
            binding.cbFever.isChecked = true
        }
        if (lower.contains("breath") || lower.contains("breathing") || lower.contains("shortness") || lower.contains("chest")) {
            binding.cbShortnessOfBreath.isChecked = true
        }
        if (lower.contains("swelling") || lower.contains("swollen") || lower.contains("redness") || lower.contains("drainage")) {
            binding.cbSwelling.isChecked = true
        }
        updateLiveRiskAssessment()
    }

    private fun startSpeechRecognition() {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.US)
            putExtra(RecognizerIntent.EXTRA_PROMPT, "Describe how you are feeling...")
        }
        speechRecognizer?.startListening(intent)
    }

    private fun setupFormListeners() {
        binding.fabVoiceRecord.setOnClickListener {
            if (isListening) {
                speechRecognizer?.stopListening()
            } else {
                if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    startSpeechRecognition()
                } else {
                    recordAudioPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                }
            }
        }

        binding.sliderPain.addOnChangeListener { _, value, _ ->
            val painInt = value.toInt()
            val label = when {
                painInt == 0 -> "0 / 10 (None)"
                painInt <= 3 -> "$painInt / 10 (Mild)"
                painInt <= 6 -> "$painInt / 10 (Moderate)"
                else -> "$painInt / 10 (Severe)"
            }
            binding.tvPainScore.text = label
            updateLiveRiskAssessment()
        }

        binding.switchMedications.setOnCheckedChangeListener { _, _ -> updateLiveRiskAssessment() }
        binding.cbShortnessOfBreath.setOnCheckedChangeListener { _, _ -> updateLiveRiskAssessment() }
        binding.cbFever.setOnCheckedChangeListener { _, _ -> updateLiveRiskAssessment() }
        binding.cbSwelling.setOnCheckedChangeListener { _, _ -> updateLiveRiskAssessment() }

        binding.btnSubmitCheckIn.setOnClickListener {
            submitCheckIn()
        }
    }

    private fun getCurrentRisk(): RiskEvaluation {
        return RiskEvaluator.evaluate(
            painLevel = binding.sliderPain.value.toInt(),
            medicationsTaken = binding.switchMedications.isChecked,
            fever = binding.cbFever.isChecked,
            shortnessOfBreath = binding.cbShortnessOfBreath.isChecked,
            swelling = binding.cbSwelling.isChecked
        )
    }

    private fun updateLiveRiskAssessment() {
        val risk = getCurrentRisk()
        binding.tvRiskBadge.text = risk.displayLabel
        binding.tvRiskBadge.setTextColor(ContextCompat.getColor(this, risk.badgeTextColorRes))
        binding.tvRiskBadge.setBackgroundResource(
            when (risk.level) {
                "high" -> R.drawable.bg_badge_high
                "moderate" -> R.drawable.bg_badge_moderate
                else -> R.drawable.bg_badge_low
            }
        )
        binding.tvAiRecommendation.text = risk.recommendation
    }

    private fun submitCheckIn() {
        val patientName = binding.etPatientName.text?.toString()?.trim()
        if (patientName.isNullOrEmpty()) {
            binding.etPatientName.error = "Patient name is required"
            return
        }

        val risk = getCurrentRisk()
        val request = CheckInCreateRequest(
            patientName = patientName,
            painLevel = binding.sliderPain.value.toInt(),
            medicationsTaken = binding.switchMedications.isChecked,
            fever = binding.cbFever.isChecked,
            shortnessOfBreath = binding.cbShortnessOfBreath.isChecked,
            swelling = binding.cbSwelling.isChecked,
            symptomsNotes = binding.etSymptomsNotes.text?.toString()?.trim(),
            riskLevel = risk.level,
            aiRecommendation = risk.recommendation
        )

        binding.btnSubmitCheckIn.isEnabled = false
        binding.btnSubmitCheckIn.text = "Submitting..."

        lifecycleScope.launch {
            val result = CareBridgeApiClient.createCheckIn(request)
            binding.btnSubmitCheckIn.isEnabled = true
            binding.btnSubmitCheckIn.text = "Submit Check-In to Hospital"

            if (result.isSuccess) {
                val checkIn = result.getOrNull()
                val spokenMessage = checkIn?.aiRecommendation ?: risk.recommendation
                speakText(spokenMessage)

                MaterialAlertDialogBuilder(this@CheckInActivity)
                    .setTitle("Check-In Recorded")
                    .setMessage("${risk.displayLabel}\n\n${spokenMessage}")
                    .setPositiveButton("Done") { dialog, _ ->
                        dialog.dismiss()
                        finish()
                    }
                    .show()
            } else {
                Toast.makeText(
                    this@CheckInActivity,
                    "Submission failed: ${result.exceptionOrNull()?.message}",
                    Toast.LENGTH_LONG
                ).show()
            }
        }
    }
}
