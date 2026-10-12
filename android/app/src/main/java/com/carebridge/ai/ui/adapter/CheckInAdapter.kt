package com.carebridge.ai.ui.adapter

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.RecyclerView
import com.carebridge.ai.R
import com.carebridge.ai.data.model.CheckIn
import com.carebridge.ai.databinding.ItemCheckinBinding

class CheckInAdapter(
    private var records: List<CheckIn> = emptyList(),
    private val onItemClick: (CheckIn) -> Unit = {}
) : RecyclerView.Adapter<CheckInAdapter.CheckInViewHolder>() {

    fun submitList(newRecords: List<CheckIn>) {
        records = newRecords
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): CheckInViewHolder {
        val binding = ItemCheckinBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return CheckInViewHolder(binding)
    }

    override fun onBindViewHolder(holder: CheckInViewHolder, position: Int) {
        holder.bind(records[position])
    }

    override fun getItemCount(): Int = records.size

    inner class CheckInViewHolder(private val binding: ItemCheckinBinding) : RecyclerView.ViewHolder(binding.root) {

        fun bind(record: CheckIn) {
            val context = binding.root.context
            binding.tvPatientName.text = record.patientName
            binding.tvCheckInTime.text = record.createdAt?.take(16)?.replace("T", " ") ?: "Recent Log"

            when (record.riskLevel.lowercase()) {
                "high" -> {
                    binding.tvCheckInRiskBadge.text = "Urgent Review"
                    binding.tvCheckInRiskBadge.setBackgroundResource(R.drawable.bg_badge_high)
                    binding.tvCheckInRiskBadge.setTextColor(ContextCompat.getColor(context, R.color.risk_high_text))
                }
                "moderate" -> {
                    binding.tvCheckInRiskBadge.text = "Nurse Attention"
                    binding.tvCheckInRiskBadge.setBackgroundResource(R.drawable.bg_badge_moderate)
                    binding.tvCheckInRiskBadge.setTextColor(ContextCompat.getColor(context, R.color.risk_moderate_text))
                }
                else -> {
                    binding.tvCheckInRiskBadge.text = "Recovery on Track"
                    binding.tvCheckInRiskBadge.setBackgroundResource(R.drawable.bg_badge_low)
                    binding.tvCheckInRiskBadge.setTextColor(ContextCompat.getColor(context, R.color.risk_low_text))
                }
            }

            binding.tvPainScore.text = "Pain: ${record.painLevel}/10"
            binding.tvMedsStatus.text = if (record.medicationsTaken) "Meds: Taken" else "Meds: Missed"

            val flags = mutableListOf<String>()
            if (record.shortnessOfBreath) flags.add("SOB")
            if (record.fever) flags.add("Fever")
            if (record.swelling) flags.add("Swelling")

            if (flags.isNotEmpty()) {
                binding.tvSymptomsCount.text = "Symptoms: ${flags.joinToString(", ")}"
                binding.tvSymptomsCount.setTextColor(ContextCompat.getColor(context, R.color.risk_high_text))
            } else {
                binding.tvSymptomsCount.text = "No red flags"
                binding.tvSymptomsCount.setTextColor(ContextCompat.getColor(context, R.color.text_secondary))
            }

            binding.tvRecommendation.text = record.aiRecommendation

            if (!record.symptomsNotes.isNullOrBlank()) {
                binding.tvSymptomsNotes.visibility = View.VISIBLE
                binding.tvSymptomsNotes.text = "Notes: ${record.symptomsNotes}"
            } else {
                binding.tvSymptomsNotes.visibility = View.GONE
            }

            binding.root.setOnClickListener { onItemClick(record) }
        }
    }
}
