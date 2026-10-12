package com.carebridge.ai.ui.adapter

import android.content.res.ColorStateList
import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.RecyclerView
import com.carebridge.ai.R
import com.carebridge.ai.data.model.User
import com.carebridge.ai.databinding.ItemUserBinding

class UserAdapter(
    private var users: List<User> = emptyList(),
    private val onItemClick: (User) -> Unit = {}
) : RecyclerView.Adapter<UserAdapter.UserViewHolder>() {

    fun submitList(newUsers: List<User>) {
        users = newUsers
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): UserViewHolder {
        val binding = ItemUserBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return UserViewHolder(binding)
    }

    override fun onBindViewHolder(holder: UserViewHolder, position: Int) {
        holder.bind(users[position])
    }

    override fun getItemCount(): Int = users.size

    inner class UserViewHolder(private val binding: ItemUserBinding) : RecyclerView.ViewHolder(binding.root) {

        fun bind(user: User) {
            binding.tvUserName.text = user.name
            binding.tvUserEmail.text = user.email
            binding.tvUserId.text = "ID: #${user.id}"

            val context = binding.root.context
            val isPatient = user.isPatient

            binding.tvUserRoleBadge.text = if (isPatient) "PATIENT" else "STAFF"
            if (isPatient) {
                binding.tvUserRoleBadge.setBackgroundResource(R.drawable.bg_badge_low)
                binding.tvUserRoleBadge.setTextColor(ContextCompat.getColor(context, R.color.risk_low_text))
            } else {
                binding.tvUserRoleBadge.setBackgroundResource(R.drawable.bg_badge_moderate)
                binding.tvUserRoleBadge.setTextColor(ContextCompat.getColor(context, R.color.secondary))
            }

            binding.root.setOnClickListener { onItemClick(user) }
        }
    }
}
