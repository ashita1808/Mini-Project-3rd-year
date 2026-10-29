import React from 'react';

interface MetricCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  variant = 'primary',
}) => {
  return (
    <div className="card shadow-sm border-0 h-100">
      <div className="card-body d-flex align-items-center justify-content-between p-3">
        <div>
          <span className="text-muted small fw-semibold text-uppercase tracking-wider">
            {title}
          </span>
          <h2 className={`h3 fw-bold mb-0 mt-1 text-${variant}`}>{value}</h2>
          {subtitle && <small className="text-muted">{subtitle}</small>}
        </div>
        <div className={`p-3 rounded-circle bg-${variant}-subtle text-${variant} fs-3`}>
          <i className={`bi ${icon}`}></i>
        </div>
      </div>
    </div>
  );
};
