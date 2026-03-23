import { Alert } from 'react-native';

export function useToast() {
  const toast = ({ title, description, variant }) => {
    Alert.alert(title || 'Notification', description || '');
  };

  return { toast };
}

export const toast = ({ title, description }) => {
  Alert.alert(title || 'Notification', description || '');
};
