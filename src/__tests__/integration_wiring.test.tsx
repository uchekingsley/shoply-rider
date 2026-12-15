import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

// 1. Auth & Launch (7 screens)
import { SplashScreen } from '../features/auth/SplashScreen';
import { WelcomeScreen } from '../features/auth/WelcomeScreen';
import { LoginScreen } from '../features/auth/LoginScreen';
import {
  ForgotPasswordScreen,
  NewPasswordScreen,
  ResetOtpScreen,
  ResetSuccessScreen,
} from '../features/auth/PasswordResetScreens';

// 2. Registration & KYC (8 screens)
import {
  ApplicationSubmittedScreen,
  DocumentVerifyScreen,
  PersonalInfoScreen,
  PhoneVerifyScreen,
  RegisterScreen,
  ReviewApplicationScreen,
  VehicleInfoScreen,
  VerificationPendingScreen,
} from '../features/kyc/KycScreens';

// 3. Main Tabs & Notifications (6 screens)
import { HomeScreen } from '../features/home/HomeScreen';
import { DeliveriesScreen } from '../features/deliveries/DeliveriesScreen';
import { EarningsScreen } from '../features/earnings/EarningsScreen';
import {
  NotificationDetailsScreen,
  NotificationsScreen,
} from '../features/notifications/NotificationsScreen';
import { ProfileScreen } from '../features/profile/ProfileScreen';

// 4. Active Delivery Operations (10 screens)
import {
  ArrivedAtPickupScreen,
  AssignmentDetailsScreen,
  CustomerArrivalScreen,
  DeliveryPinScreen,
  DeliverySuccessScreen,
  InTransitScreen,
  IssueSubmittedScreen,
  NavigationToPickupScreen,
  PickupConfirmationScreen,
  ReportIssueScreen,
} from '../features/deliveries/ActiveDeliveryScreens';

// 5. Earnings & Payouts Flow (7 screens)
import {
  AddBankAccountScreen,
  BankAccountsScreen,
  TransactionDetailsScreen,
  TransactionHistoryScreen,
  WithdrawalConfirmScreen,
  WithdrawalDetailsScreen,
  WithdrawalScreen,
} from '../features/earnings/EarningsFlowScreens';

// 6. Profile, Settings, Support & Restricted (10 screens)
import {
  AccountRestrictedScreen,
  AccountStatusScreen,
  ChangePasswordScreen,
  ContactSupportScreen,
  DocumentsProfileScreen,
  FaqScreen,
  PersonalProfileScreen,
  SettingsScreen,
  TicketDetailsScreen,
  VehicleProfileScreen,
} from '../features/profile/ProfileFlowScreens';

// 7. Every Expo Router App Route (24 routes)
import RootLayout from '../app/_layout';
import IndexRoute from '../app/index';
import AuthLayout from '../app/(auth)/_layout';
import WelcomeRoute from '../app/(auth)/welcome';
import LoginRoute from '../app/(auth)/login';
import RegisterRoute from '../app/(auth)/register';
import ForgotPasswordRoute from '../app/(auth)/forgot-password';
import VerificationPendingRoute from '../app/(auth)/verification-pending';
import RestrictedRoute from '../app/(auth)/restricted';
import TabsLayout from '../app/(tabs)/_layout';
import HomeTabRoute from '../app/(tabs)/index';
import DeliveriesTabRoute from '../app/(tabs)/deliveries';
import EarningsTabRoute from '../app/(tabs)/earnings';
import NotificationsTabRoute from '../app/(tabs)/notifications';
import ProfileTabRoute from '../app/(tabs)/profile';
import DeliveryFlowRoute from '../app/delivery/[id]';
import TransactionsRoute from '../app/earnings/transactions';
import WithdrawRoute from '../app/earnings/withdraw';
import BanksRoute from '../app/earnings/banks';
import PersonalProfileRoute from '../app/profile/personal';
import VehicleProfileRoute from '../app/profile/vehicle';
import DocumentsProfileRoute from '../app/profile/documents';
import AccountStatusRoute from '../app/profile/status';
import SettingsRoute from '../app/profile/settings';
import FaqRoute from '../app/profile/faq';
import SupportRoute from '../app/profile/support';

import { riderApi } from '../services/api';
import type { DeliveryAssignment } from '../types/rider';

const mockDelivery: DeliveryAssignment = {
  id: 'del-100',
  orderId: 'ORD-7788',
  riderId: 'rid-1',
  status: 'assigned',
  riderFee: 2500,
  assignedAt: '2026-12-15T10:00:00Z',
  order: {
    id: 'ORD-7788',
    status: 'Processing',
    total: 42000,
    paymentMethod: 'card',
    paymentStatus: 'paid',
    deliveryAddress: {
      fullName: 'Adebayo Kunle',
      phoneNumber: '08031234567',
      state: 'Lagos',
      cityOrLGA: 'Lekki',
      streetAddress: '14 Admiralty Way',
    },
    items: [
      {
        productId: 'p1',
        productName: 'Smartwatch',
        quantity: 1,
        unitPrice: 42000,
        subtotal: 42000,
      },
    ],
  },
};

describe('Complete 48-screen & 26-route wiring audit', () => {
  it('verifies all 48 feature screen components are defined functions', () => {
    const all48Screens = [
      // Auth & Launch (7)
      SplashScreen,
      WelcomeScreen,
      LoginScreen,
      ForgotPasswordScreen,
      ResetOtpScreen,
      NewPasswordScreen,
      ResetSuccessScreen,
      // KYC (8)
      RegisterScreen,
      PhoneVerifyScreen,
      PersonalInfoScreen,
      VehicleInfoScreen,
      DocumentVerifyScreen,
      ReviewApplicationScreen,
      ApplicationSubmittedScreen,
      VerificationPendingScreen,
      // Tabs & Notifications (6)
      HomeScreen,
      DeliveriesScreen,
      EarningsScreen,
      NotificationsScreen,
      NotificationDetailsScreen,
      ProfileScreen,
      // Active Delivery (10)
      AssignmentDetailsScreen,
      NavigationToPickupScreen,
      ArrivedAtPickupScreen,
      PickupConfirmationScreen,
      InTransitScreen,
      CustomerArrivalScreen,
      DeliveryPinScreen,
      DeliverySuccessScreen,
      ReportIssueScreen,
      IssueSubmittedScreen,
      // Earnings & Payouts (7)
      TransactionHistoryScreen,
      TransactionDetailsScreen,
      WithdrawalScreen,
      BankAccountsScreen,
      AddBankAccountScreen,
      WithdrawalConfirmScreen,
      WithdrawalDetailsScreen,
      // Profile, Settings & Support (10)
      PersonalProfileScreen,
      VehicleProfileScreen,
      DocumentsProfileScreen,
      AccountStatusScreen,
      SettingsScreen,
      ChangePasswordScreen,
      FaqScreen,
      ContactSupportScreen,
      TicketDetailsScreen,
      AccountRestrictedScreen,
    ];

    expect(all48Screens).toHaveLength(48);
    all48Screens.forEach((Comp) => {
      expect(typeof Comp).toBe('function');
    });
  });

  it('verifies all 26 expo-router routes & layouts are wired and defined', () => {
    const allRoutes = [
      RootLayout,
      IndexRoute,
      AuthLayout,
      WelcomeRoute,
      LoginRoute,
      RegisterRoute,
      ForgotPasswordRoute,
      VerificationPendingRoute,
      RestrictedRoute,
      TabsLayout,
      HomeTabRoute,
      DeliveriesTabRoute,
      EarningsTabRoute,
      NotificationsTabRoute,
      ProfileTabRoute,
      DeliveryFlowRoute,
      TransactionsRoute,
      WithdrawRoute,
      BanksRoute,
      PersonalProfileRoute,
      VehicleProfileRoute,
      DocumentsProfileRoute,
      AccountStatusRoute,
      SettingsRoute,
      FaqRoute,
      SupportRoute,
    ];

    expect(allRoutes).toHaveLength(26);
    allRoutes.forEach((RouteComp) => {
      expect(typeof RouteComp).toBe('function');
    });
  });

  it('integration: executes full delivery lifecycle (Accept -> Pickup -> Transit -> PIN -> Success)', async () => {
    jest
      .spyOn(riderApi, 'acceptDelivery')
      .mockResolvedValue({ delivery: { ...mockDelivery, status: 'accepted' } });
    jest
      .spyOn(riderApi, 'updateStatus')
      .mockResolvedValueOnce({ delivery: { ...mockDelivery, status: 'picked_up' } })
      .mockResolvedValueOnce({ delivery: { ...mockDelivery, status: 'in_transit' } });
    jest
      .spyOn(riderApi, 'completeDelivery')
      .mockResolvedValue({ delivery: { ...mockDelivery, status: 'delivered' } });

    const onUpdated = jest.fn();
    const onNavigateToPickup = jest.fn();

    // 1. Accept Delivery
    const assignView = render(
      <AssignmentDetailsScreen
        delivery={mockDelivery}
        token="jwt-1"
        onUpdated={onUpdated}
        onBack={jest.fn()}
        onNavigateToPickup={onNavigateToPickup}
      />
    );
    fireEvent.press(assignView.getByText('Accept Delivery'));
    await waitFor(() => expect(onNavigateToPickup).toHaveBeenCalledTimes(1));

    // 2. Pickup Confirmation
    const onStartTransit = jest.fn();
    const pickupView = render(
      <PickupConfirmationScreen
        delivery={{ ...mockDelivery, status: 'accepted' }}
        token="jwt-1"
        onUpdated={onUpdated}
        onBack={jest.fn()}
        onStartTransit={onStartTransit}
      />
    );
    fireEvent.press(pickupView.getByText('I have collected and verified all items'));
    fireEvent.press(pickupView.getByText('Start Delivery to Customer'));
    await waitFor(() => expect(onStartTransit).toHaveBeenCalledTimes(1));

    // 3. In Transit -> Arrived at Customer
    const onArrivedAtCustomer = jest.fn();
    const transitView = render(
      <InTransitScreen
        delivery={{ ...mockDelivery, status: 'picked_up' }}
        token="jwt-1"
        onUpdated={onUpdated}
        onBack={jest.fn()}
        onArrivedAtCustomer={onArrivedAtCustomer}
        onReportIssue={jest.fn()}
      />
    );
    fireEvent.press(transitView.getByText('Arrived at Customer'));
    await waitFor(() => expect(onArrivedAtCustomer).toHaveBeenCalledTimes(1));

    // 4. Customer PIN Verification -> Delivery Success
    const onSuccess = jest.fn();
    const pinView = render(
      <DeliveryPinScreen
        delivery={{ ...mockDelivery, status: 'in_transit' }}
        token="jwt-1"
        onUpdated={onUpdated}
        onBack={jest.fn()}
        onSuccess={onSuccess}
      />
    );
    fireEvent.changeText(pinView.getByPlaceholderText('• • • •'), '4912');
    fireEvent.press(pinView.getByText('Complete Delivery'));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));

    const successView = render(
      <DeliverySuccessScreen delivery={{ ...mockDelivery, status: 'delivered' }} onDone={jest.fn()} />
    );
    expect(successView.getByText('Delivery Completed!')).toBeTruthy();
  });
});



import { IncomingOfferModal, OfflineQueueBanner } from '../shared/components';

describe('Group 1 missing-flow integration checks', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('wires ForgotPasswordScreen to live riderApi.forgotPassword', async () => {
    const forgotSpy = jest
      .spyOn(riderApi, 'forgotPassword')
      .mockResolvedValue({ message: 'Sent' });
    const onNext = jest.fn();

    const { getByPlaceholderText, getByText } = render(
      <ForgotPasswordScreen onBack={jest.fn()} onNext={onNext} />
    );
    fireEvent.changeText(getByPlaceholderText('08031234567 or email'), 'rider@shoply.ng');
    fireEvent.press(getByText('Send 6-Digit Code'));

    await waitFor(() => {
      expect(forgotSpy).toHaveBeenCalledWith('rider@shoply.ng');
      expect(onNext).toHaveBeenCalledWith('rider@shoply.ng');
    });
  });

  it('wires ContactSupportScreen to live riderApi.createSupportTicket', async () => {
    const tktSpy = jest
      .spyOn(riderApi, 'createSupportTicket')
      .mockResolvedValue({ ticket: { id: 'tkt-1', subject: 'Payout', status: 'open' } });
    const onSubmitted = jest.fn();

    const { getByPlaceholderText, getByText } = render(
      <ContactSupportScreen token="jwt-1" onBack={jest.fn()} onSubmitted={onSubmitted} />
    );
    fireEvent.changeText(getByPlaceholderText('e.g. Payout delay'), 'Payout');
    fireEvent.changeText(getByPlaceholderText('Describe your issue...'), 'Delayed 1 hr');
    fireEvent.press(getByText('Send Ticket'));

    await waitFor(() => {
      expect(tktSpy).toHaveBeenCalledWith('jwt-1', {
        subject: 'Payout',
        message: 'Delayed 1 hr',
      });
      expect(onSubmitted).toHaveBeenCalledWith('Payout');
    });
  });

  it('filters deliveries by search query and renders IncomingOfferModal + OfflineQueueBanner', async () => {
    const syncSpy = jest.fn().mockResolvedValue(1);
    const bannerView = render(<OfflineQueueBanner queuedCount={2} onSync={syncSpy} />);
    expect(bannerView.getByText('2 offline action(s) pending')).toBeTruthy();
    fireEvent.press(bannerView.getByText('Retry'));
    await waitFor(() => expect(syncSpy).toHaveBeenCalledTimes(1));

    const acceptSpy = jest
      .spyOn(riderApi, 'acceptDelivery')
      .mockResolvedValue({ delivery: { ...mockDelivery, status: 'accepted' } });
    const onAccepted = jest.fn();
    const modalView = render(
      <IncomingOfferModal
        delivery={mockDelivery}
        token="jwt-1"
        onAccepted={onAccepted}
        onDeclined={jest.fn()}
        onDismiss={jest.fn()}
      />
    );
    expect(modalView.getByText('NEW DISPATCH OFFER')).toBeTruthy();
    fireEvent.press(modalView.getByText('Accept Offer'));
    await waitFor(() => expect(acceptSpy).toHaveBeenCalledWith('jwt-1', 'del-100'));

    const delView = render(
      <DeliveriesScreen
        profile={null}
        deliveries={[mockDelivery]}
        refreshing={false}
        onRefresh={jest.fn()}
        onToggleOnline={jest.fn()}
        onSelectDelivery={jest.fn()}
      />
    );
    fireEvent.changeText(
      delView.getByPlaceholderText('Search by order ID, customer, or city...'),
      'Abuja'
    );
    expect(delView.queryByText('Adebayo Kunle')).toBeNull();
  });
});
