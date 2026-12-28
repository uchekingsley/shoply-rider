import React, { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrivedAtPickupScreen,
  AssignmentDetailsScreen,
  CustomerArrivalScreen,
  DeliveryPinScreen,
  DeliverySuccessScreen,
  HubReturnConfirmedScreen,
  InTransitScreen,
  IssueSubmittedScreen,
  NavigationToPickupScreen,
  PickupConfirmationScreen,
  ReportIssueScreen,
  ReturnToHubScreen,
} from '../../features/deliveries/ActiveDeliveryScreens';
import { StateResultView } from '../../shared/components';
import { riderApi } from '../../services/api';
import { useRiderStore } from '../../store/useRiderStore';
import type { DeliveryAssignment } from '../../types/rider';

type DeliveryStage =
  | 'assignment'
  | 'nav_pickup'
  | 'arrived_pickup'
  | 'confirm_pickup'
  | 'in_transit'
  | 'arrived_customer'
  | 'pin'
  | 'success'
  | 'report_issue'
  | 'issue_submitted'
  | 'return_to_hub'
  | 'hub_returned';

function initialStageFor(delivery?: DeliveryAssignment): DeliveryStage {
  if (!delivery) return 'assignment';
  switch (delivery.status) {
    case 'accepted':
      return 'nav_pickup';
    case 'picked_up':
    case 'in_transit':
      return 'in_transit';
    case 'delivered':
      return 'success';
    case 'issue_reported':
      return 'issue_submitted';
    case 'returning_to_hub':
      return 'return_to_hub';
    case 'returned_to_hub':
      return 'hub_returned';
    default:
      return 'assignment';
  }
}

export default function DeliveryFlowRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const token = useRiderStore((s) => s.token) || '';
  const delivery = useRiderStore((s) => s.deliveries.find((d) => d.id === id));
  const upsertDelivery = useRiderStore((s) => s.upsertDelivery);
  const refreshData = useRiderStore((s) => s.refreshData);

  const [stage, setStage] = useState<DeliveryStage>(() => initialStageFor(delivery));

  useEffect(() => {
    if (!delivery && token && id) {
      void riderApi
        .getDelivery(token, id)
        .then((res) => {
          upsertDelivery(res.delivery);
          setStage(initialStageFor(res.delivery));
        })
        .catch(() => {});
    }
  }, [delivery, token, id, upsertDelivery]);

  useEffect(() => {
    if (!delivery) return;
    if (delivery.status === 'returning_to_hub' && stage !== 'return_to_hub' && stage !== 'hub_returned') {
      setStage('return_to_hub');
    } else if (delivery.status === 'returned_to_hub' && stage !== 'hub_returned') {
      setStage('hub_returned');
    }
  }, [delivery?.status, stage]);

  if (!delivery) {
    return (
      <StateResultView
        variant="warning"
        icon="bicycle-outline"
        title="Delivery Not Found"
        subtitle="This delivery assignment could not be loaded."
        primaryLabel="Back to Deliveries"
        onPrimary={() => router.back()}
      />
    );
  }

  const handleUpdated = (updated: DeliveryAssignment) => {
    upsertDelivery(updated);
    void refreshData();
  };

  if (stage === 'nav_pickup') {
    return (
      <NavigationToPickupScreen
        delivery={delivery}
        onBack={() => router.back()}
        onArrived={() => setStage('arrived_pickup')}
        onReportIssue={() => setStage('report_issue')}
      />
    );
  }
  if (stage === 'arrived_pickup') {
    return (
      <ArrivedAtPickupScreen
        delivery={delivery}
        onBack={() => setStage('nav_pickup')}
        onProceedToConfirm={() => setStage('confirm_pickup')}
      />
    );
  }
  if (stage === 'confirm_pickup') {
    return (
      <PickupConfirmationScreen
        delivery={delivery}
        token={token}
        onUpdated={handleUpdated}
        onBack={() => setStage('arrived_pickup')}
        onStartTransit={() => setStage('in_transit')}
      />
    );
  }
  if (stage === 'in_transit') {
    return (
      <InTransitScreen
        delivery={delivery}
        token={token}
        onUpdated={handleUpdated}
        onBack={() => router.back()}
        onArrivedAtCustomer={() => setStage('arrived_customer')}
        onReportIssue={() => setStage('report_issue')}
      />
    );
  }
  if (stage === 'arrived_customer') {
    return (
      <CustomerArrivalScreen
        delivery={delivery}
        onBack={() => setStage('in_transit')}
        onEnterPin={() => setStage('pin')}
        onReportIssue={() => setStage('report_issue')}
      />
    );
  }
  if (stage === 'pin') {
    return (
      <DeliveryPinScreen
        delivery={delivery}
        token={token}
        onUpdated={handleUpdated}
        onBack={() => setStage('arrived_customer')}
        onSuccess={() => setStage('success')}
      />
    );
  }
  if (stage === 'success') {
    return (
      <DeliverySuccessScreen
        delivery={delivery}
        onDone={() => router.replace('/(tabs)')}
      />
    );
  }
  if (stage === 'report_issue') {
    return (
      <ReportIssueScreen
        delivery={delivery}
        token={token}
        onUpdated={handleUpdated}
        onBack={() => setStage(initialStageFor(delivery))}
        onSubmitted={() => setStage('issue_submitted')}
      />
    );
  }
  if (stage === 'issue_submitted') {
    return (
      <IssueSubmittedScreen
        delivery={delivery}
        onDone={() => router.replace('/(tabs)')}
      />
    );
  }
  if (stage === 'return_to_hub') {
    return (
      <ReturnToHubScreen
        delivery={delivery}
        token={token}
        onUpdated={handleUpdated}
        onBack={() => router.back()}
        onReturned={() => setStage('hub_returned')}
      />
    );
  }
  if (stage === 'hub_returned') {
    return (
      <HubReturnConfirmedScreen
        delivery={delivery}
        onDone={() => router.replace('/(tabs)')}
      />
    );
  }

  return (
    <AssignmentDetailsScreen
      delivery={delivery}
      token={token}
      onUpdated={handleUpdated}
      onBack={() => router.back()}
      onNavigateToPickup={() => setStage('nav_pickup')}
    />
  );
}

