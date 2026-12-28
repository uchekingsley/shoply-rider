import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { THEME } from '../theme';
import type { DeliveryStatus, VerificationStatus } from '../../types/rider';

type AnyStatus = DeliveryStatus | VerificationStatus;

const STATUS_CONFIG: Record<AnyStatus, { label: string; bg: string; color: string }> = {
  assigned: { label: 'Assigned', bg: THEME.colors.infoSoft, color: THEME.colors.info },
  accepted: { label: 'Accepted', bg: THEME.colors.limeSoft, color: THEME.colors.obsidian },
  picked_up: { label: 'Picked Up', bg: THEME.colors.warningSoft, color: THEME.colors.warning },
  in_transit: { label: 'In Transit', bg: THEME.colors.infoSoft, color: THEME.colors.info },
  delivered: { label: 'Delivered', bg: THEME.colors.successSoft, color: THEME.colors.success },
  rejected: { label: 'Rejected', bg: THEME.colors.dangerSoft, color: THEME.colors.danger },
  issue_reported: {
    label: 'Issue Reported',
    bg: THEME.colors.dangerSoft,
    color: THEME.colors.danger,
  },
  returning_to_hub: {
    label: 'Return to Hub',
    bg: THEME.colors.warningSoft,
    color: THEME.colors.warning,
  },
  returned_to_hub: {
    label: 'At Hub',
    bg: THEME.colors.successSoft,
    color: THEME.colors.success,
  },
  pending: { label: 'Pending Review', bg: THEME.colors.warningSoft, color: THEME.colors.warning },
  approved: { label: 'Approved', bg: THEME.colors.successSoft, color: THEME.colors.success },
  suspended: { label: 'Suspended', bg: THEME.colors.dangerSoft, color: THEME.colors.danger },
};

export function StatusBadge({ status }: { status: AnyStatus }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status.toUpperCase(),
    bg: THEME.colors.bg,
    color: THEME.colors.muted,
  };

  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});

