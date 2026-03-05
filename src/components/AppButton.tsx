import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';

// 1. Add 'disabled?: boolean;' to the interface
interface AppButtonProps {
  title: string;
  onPress: () => void;
  color?: string;
  style?: ViewStyle | ViewStyle[] | any;
  textStyle?: TextStyle | TextStyle[] | any;
  disabled?: boolean; // <--- NEW 
}

export const AppButton: React.FC<AppButtonProps> = ({ 
    title, 
    onPress, 
    color = '#007bff', 
    style, 
    textStyle, 
    disabled // <--- NEW
}) => {
  return (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: color }, style]}
      onPress={onPress}
      disabled={disabled} // <--- NEW: Passes the disabled state to React Native
      activeOpacity={0.7}
    >
      <Text style={[styles.text, textStyle]}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: { 
      padding: 15, 
      borderRadius: 8, 
      alignItems: 'center', 
      justifyContent: 'center',
      marginTop: 10
  },
  text: { 
      color: '#fff', 
      fontWeight: 'bold', 
      fontSize: 16 
  }
});