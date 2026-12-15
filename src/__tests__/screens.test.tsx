import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import {
  DeliveryPinScreen,
  PickupConfirmationScreen,
} from '../features/deliveries/ActiveDeliveryScreens';
import { WithdrawalScreen } from '../features/earnings/EarningsFlowScreens';
import { riderApi } from '../services/api';
import type { DeliveryAssignment } from '../types/rider';

const sampleDelivery: DeliveryAssignment = {
  id: 'del-1',
  orderId: 'ORD-1001',
  riderId: 'rid-1',
  status: 'in_transit',
  riderFee: 2000,
  assignedAt: '2026-12-15T10:00:00Z',
  order: {
    id: 'ORD-1001',
    status: 'In Transit',
    total: 25000,
    paymentMethod: 'card',
    paymentStatus: 'paid',
    deliveryAddress: {
      fullName: 'Chidi Obi',
      phoneNumber: '08031234567',
      state: 'Lagos',
      cityOrLGA: 'Ikeja',
      streetAddress: '14 Allen Avenue',
    },
    items: [
      {
        productId: 'p1',
        productName: 'Headphones',
        quantity: 1,
        unitPrice: 25000,
        subtotal: 25000,
      },
    ],
  },
};

describe('Rider flow guards', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('blocks PickupConfirmationScreen until checklist is ticked', () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const updateSpy = jest.spyOn(riderApi, 'updateStatus');

    const { getByText } = render(
      <PickupConfirmationScreen
        delivery={sampleDelivery}
        token="tok"
        onUpdated={jest.fn()}
        onBack={jest.fn()}
        onStartTransit={jest.fn()}
      />
    );

    fireEvent.press(getByText('Start Delivery to Customer'));
    expect(alertSpy).toHaveBeenCalled();
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it('validates 4-digit PIN before calling completeDelivery', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const completeSpy = jest
      .spyOn(riderApi, 'completeDelivery')
      .mockResolvedValue({ delivery: { ...sampleDelivery, status: 'delivered' } });
    const onSuccess = jest.fn();

    const { getByPlaceholderText, getByText } = render(
      <DeliveryPinScreen
        delivery={sampleDelivery}
        token="tok"
        onUpdated={jest.fn()}
        onBack={jest.fn()}
        onSuccess={onSuccess}
      />
    );

    fireEvent.changeText(getByPlaceholderText('• • • •'), '12');
    fireEvent.press(getByText('Complete Delivery'));
    expect(alertSpy).toHaveBeenCalledWith(
      'Invalid PIN',
      'Please enter the 4-digit delivery PIN from the customer.'
    );
    expect(completeSpy).not.toHaveBeenCalled();

    fireEvent.changeText(getByPlaceholderText('• • • •'), '4829');
    fireEvent.press(getByText('Complete Delivery'));

    await waitFor(() => {
      expect(completeSpy).toHaveBeenCalledWith('tok', 'del-1', '4829');
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('validates minimum amount and balance in WithdrawalScreen', () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const onContinue = jest.fn();

    const { getByPlaceholderText, getByText } = render(
      <WithdrawalScreen
        availableBalance={4000}
        selectedBank={{
          id: 'b1',
          bankName: 'GTBank',
          accountNumber: '0123456789',
          accountName: 'Tunde Ade',
        }}
        onBack={jest.fn()}
        onSelectBank={jest.fn()}
        onContinue={onContinue}
      />
    );

    fireEvent.changeText(getByPlaceholderText('e.g. 5000'), '200');
    fireEvent.press(getByText('Continue'));
    expect(alertSpy).toHaveBeenCalledWith('Minimum Withdrawal', 'Minimum withdrawal is ₦500.');

    fireEvent.changeText(getByPlaceholderText('e.g. 5000'), '5000');
    fireEvent.press(getByText('Continue'));
    expect(alertSpy).toHaveBeenCalledWith(
      'Insufficient Balance',
      'Amount exceeds available earnings.'
    );

    fireEvent.changeText(getByPlaceholderText('e.g. 5000'), '2500');
    fireEvent.press(getByText('Continue'));
    expect(onContinue).toHaveBeenCalledWith(2500);
  });
});

