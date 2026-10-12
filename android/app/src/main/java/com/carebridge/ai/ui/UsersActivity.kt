package com.carebridge.ai.ui

import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.LayoutInflater
import android.view.View
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.carebridge.ai.R
import com.carebridge.ai.data.api.CareBridgeApiClient
import com.carebridge.ai.data.model.User
import com.carebridge.ai.data.model.UserCreateRequest
import com.carebridge.ai.databinding.ActivityUsersBinding
import com.carebridge.ai.databinding.DialogCreateUserBinding
import com.carebridge.ai.ui.adapter.UserAdapter
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.tabs.TabLayout
import kotlinx.coroutines.launch

class UsersActivity : AppCompatActivity() {

    private lateinit var binding: ActivityUsersBinding
    private val userAdapter = UserAdapter()
    private var allUsers: List<User> = emptyList()
    private var currentFilterRole: String? = null // null means All

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityUsersBinding.inflate(layoutInflater)
        setContentView(binding.root)

        setupToolbar()
        setupRecyclerView()
        setupListeners()
        loadUsers()
    }

    private fun setupToolbar() {
        binding.toolbar.setNavigationOnClickListener {
            finish()
        }
    }

    private fun setupRecyclerView() {
        binding.rvUsers.layoutManager = LinearLayoutManager(this)
        binding.rvUsers.adapter = userAdapter
    }

    private fun setupListeners() {
        binding.swipeRefreshUsers.setOnRefreshListener {
            loadUsers()
        }

        binding.tabRoleFilter.addOnTabSelectedListener(object : TabLayout.OnTabSelectedListener {
            override fun onTabSelected(tab: TabLayout.Tab?) {
                currentFilterRole = when (tab?.position) {
                    1 -> "patient"
                    2 -> "hospital_staff"
                    else -> null
                }
                applyFilter()
            }

            override fun onTabUnselected(tab: TabLayout.Tab?) {}
            override fun onTabReselected(tab: TabLayout.Tab?) {}
        })

        binding.etSearchUsers.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {
                applyFilter()
            }
            override fun afterTextChanged(s: Editable?) {}
        })

        binding.fabAddUser.setOnClickListener {
            showRegisterUserDialog()
        }
    }

    private fun loadUsers() {
        binding.swipeRefreshUsers.isRefreshing = true
        lifecycleScope.launch {
            val result = CareBridgeApiClient.getUsers()
            binding.swipeRefreshUsers.isRefreshing = false

            if (result.isSuccess) {
                allUsers = result.getOrNull() ?: emptyList()
                applyFilter()
            } else {
                Toast.makeText(this@UsersActivity, "Failed to load users: ${result.exceptionOrNull()?.message}", Toast.LENGTH_SHORT).show()
                binding.tvEmptyUsers.visibility = View.VISIBLE
                binding.tvEmptyUsers.text = "Error connecting to backend."
            }
        }
    }

    private fun applyFilter() {
        val query = binding.etSearchUsers.text?.toString()?.trim()?.lowercase() ?: ""
        val filtered = allUsers.filter { user ->
            val matchesRole = when (currentFilterRole) {
                "patient" -> user.isPatient
                "hospital_staff" -> user.isStaff
                else -> true
            }
            val matchesQuery = query.isEmpty() ||
                user.name.lowercase().contains(query) ||
                user.email.lowercase().contains(query)

            matchesRole && matchesQuery
        }

        userAdapter.submitList(filtered)
        if (filtered.isEmpty()) {
            binding.tvEmptyUsers.visibility = View.VISIBLE
            binding.tvEmptyUsers.text = if (allUsers.isEmpty()) "No users registered yet." else "No matching users found."
        } else {
            binding.tvEmptyUsers.visibility = View.GONE
        }
    }

    private fun showRegisterUserDialog() {
        val dialogBinding = DialogCreateUserBinding.inflate(LayoutInflater.from(this))

        MaterialAlertDialogBuilder(this)
            .setView(dialogBinding.root)
            .setPositiveButton("Register", null) // Overridden below to prevent auto-close on validation error
            .setNegativeButton(R.string.action_cancel) { dialog, _ ->
                dialog.dismiss()
            }
            .create().apply {
                show()
                getButton(android.app.AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                    val name = dialogBinding.etNewUserName.text?.toString()?.trim() ?: ""
                    val email = dialogBinding.etNewUserEmail.text?.toString()?.trim() ?: ""
                    val password = dialogBinding.etNewUserPassword.text?.toString() ?: ""
                    val role = if (dialogBinding.rbPatient.isChecked) "patient" else "hospital_staff"

                    if (name.length < 2) {
                        dialogBinding.etNewUserName.error = "Name must be at least 2 characters"
                        return@setOnClickListener
                    }
                    if (!android.util.Patterns.EMAIL_ADDRESS.matcher(email).matches()) {
                        dialogBinding.etNewUserEmail.error = "Enter a valid email"
                        return@setOnClickListener
                    }
                    if (password.length < 6) {
                        dialogBinding.etNewUserPassword.error = "Password must be at least 6 characters"
                        return@setOnClickListener
                    }

                    lifecycleScope.launch {
                        val req = UserCreateRequest(name = name, email = email, password = password, role = role)
                        val result = CareBridgeApiClient.createUser(req)

                        if (result.isSuccess) {
                            Toast.makeText(this@UsersActivity, "User created successfully!", Toast.LENGTH_SHORT).show()
                            dismiss()
                            loadUsers()
                        } else {
                            Toast.makeText(this@UsersActivity, "Error: ${result.exceptionOrNull()?.message}", Toast.LENGTH_LONG).show()
                        }
                    }
                }
            }
    }
}
