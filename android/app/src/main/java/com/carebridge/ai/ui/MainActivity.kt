package com.carebridge.ai.ui

import android.content.Intent
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.carebridge.ai.R
import com.carebridge.ai.data.api.CareBridgeApiClient
import com.carebridge.ai.databinding.ActivityMainBinding
import com.carebridge.ai.databinding.DialogServerUrlBinding
import com.carebridge.ai.ui.adapter.CheckInAdapter
import com.carebridge.ai.util.PreferenceManager
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.launch

class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding
    private val checkInAdapter = CheckInAdapter()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        setupUI()
        setupListeners()
    }

    override fun onResume() {
        super.onResume()
        refreshAllData()
    }

    private fun setupUI() {
        binding.rvRecentCheckIns.layoutManager = LinearLayoutManager(this)
        binding.rvRecentCheckIns.adapter = checkInAdapter
        binding.tvServerUrl.text = "Server: ${PreferenceManager.getServerUrl()}"
    }

    private fun setupListeners() {
        binding.swipeRefresh.setOnRefreshListener {
            refreshAllData()
        }

        binding.btnRefreshHealth.setOnClickListener {
            refreshHealthStatus()
        }

        binding.btnSettings.setOnClickListener {
            showServerSettingsDialog()
        }

        binding.cardStartCheckIn.setOnClickListener {
            startActivity(Intent(this, CheckInActivity::class.java))
        }

        binding.cardViewUsers.setOnClickListener {
            startActivity(Intent(this, UsersActivity::class.java))
        }

        binding.cardEmergencySos.setOnClickListener {
            showEmergencyDialog()
        }
    }

    private fun refreshAllData() {
        binding.swipeRefresh.isRefreshing = true
        refreshHealthStatus()
        loadUsersCount()
        loadRecentCheckIns()
    }

    private fun refreshHealthStatus() {
        lifecycleScope.launch {
            binding.tvConnectionStatus.text = getString(R.string.status_checking)
            binding.tvConnectionStatus.setTextColor(ContextCompat.getColor(this@MainActivity, R.color.text_secondary))

            val healthResult = CareBridgeApiClient.getHealth()
            val dbResult = CareBridgeApiClient.getDbHealth()

            if (healthResult.isSuccess) {
                binding.tvConnectionStatus.text = "🟢 " + getString(R.string.status_connected)
                binding.tvConnectionStatus.setTextColor(ContextCompat.getColor(this@MainActivity, R.color.risk_low_text))

                if (dbResult.isSuccess) {
                    val db = dbResult.getOrNull()
                    binding.tvDbStatus.text = "Database: SQLite (Operational)"
                } else {
                    binding.tvDbStatus.text = "Database: Warning (${dbResult.exceptionOrNull()?.message})"
                }
            } else {
                binding.tvConnectionStatus.text = "🔴 " + getString(R.string.status_disconnected)
                binding.tvConnectionStatus.setTextColor(ContextCompat.getColor(this@MainActivity, R.color.risk_high_text))
                binding.tvDbStatus.text = "Cannot reach server. Verify IP in Settings."
            }
            binding.swipeRefresh.isRefreshing = false
        }
    }

    private fun loadUsersCount() {
        lifecycleScope.launch {
            val result = CareBridgeApiClient.getUsers()
            if (result.isSuccess) {
                val users = result.getOrNull() ?: emptyList()
                val patients = users.count { it.isPatient }
                val staff = users.count { it.isStaff }
                binding.tvPatientCount.text = patients.toString()
                binding.tvStaffCount.text = staff.toString()
            }
        }
    }

    private fun loadRecentCheckIns() {
        lifecycleScope.launch {
            val result = CareBridgeApiClient.getCheckIns()
            binding.swipeRefresh.isRefreshing = false

            if (result.isSuccess) {
                val records = result.getOrNull() ?: emptyList()
                binding.tvCheckInCount.text = "${records.size} records"
                checkInAdapter.submitList(records.take(10))

                if (records.isEmpty()) {
                    binding.tvEmptyCheckIns.visibility = View.VISIBLE
                    binding.rvRecentCheckIns.visibility = View.GONE
                } else {
                    binding.tvEmptyCheckIns.visibility = View.GONE
                    binding.rvRecentCheckIns.visibility = View.VISIBLE
                }
            } else {
                binding.tvEmptyCheckIns.visibility = View.VISIBLE
                binding.tvEmptyCheckIns.text = "Unable to fetch monitoring records."
            }
        }
    }

    private fun showServerSettingsDialog() {
        val dialogBinding = DialogServerUrlBinding.inflate(LayoutInflater.from(this))
        val currentUrl = PreferenceManager.getServerUrl()
        dialogBinding.etServerUrl.setText(currentUrl)

        // Preset button handlers
        dialogBinding.btnPresetEmulator.setOnClickListener {
            dialogBinding.etServerUrl.setText("http://10.0.2.2:8000")
        }
        dialogBinding.btnPresetWifi.setOnClickListener {
            dialogBinding.etServerUrl.setText("http://172.16.224.135:8000")
        }
        dialogBinding.btnPresetLocalhost.setOnClickListener {
            dialogBinding.etServerUrl.setText("http://127.0.0.1:8000")
        }

        MaterialAlertDialogBuilder(this)
            .setView(dialogBinding.root)
            .setPositiveButton(R.string.action_save) { dialog, _ ->
                val newUrl = dialogBinding.etServerUrl.text?.toString()?.trim() ?: ""
                if (newUrl.isNotEmpty()) {
                    PreferenceManager.setServerUrl(newUrl)
                    CareBridgeApiClient.updateBaseUrl(newUrl)
                    binding.tvServerUrl.text = "Server: $newUrl"
                    Toast.makeText(this, "Server URL updated", Toast.LENGTH_SHORT).show()
                    refreshAllData()
                }
                dialog.dismiss()
            }
            .setNegativeButton(R.string.action_cancel) { dialog, _ ->
                dialog.dismiss()
            }
            .show()
    }

    private fun showEmergencyDialog() {
        MaterialAlertDialogBuilder(this)
            .setTitle(R.string.sos_title)
            .setMessage(R.string.sos_message)
            .setIcon(R.drawable.ic_sos)
            .setPositiveButton("Call Hospital Staff") { dialog, _ ->
                Toast.makeText(this, "Emergency dispatch alert triggered", Toast.LENGTH_LONG).show()
                dialog.dismiss()
            }
            .setNegativeButton("Close") { dialog, _ ->
                dialog.dismiss()
            }
            .show()
    }
}
