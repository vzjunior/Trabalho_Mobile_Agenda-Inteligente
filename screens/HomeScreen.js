import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Title, Paragraph, Button } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';

export default function HomeScreen({ navigation }) {
  const menuItems = [
    { title: 'Eventos', icon: 'event', screen: 'Events', color: '#2196F3' },
    { title: 'Contatos', icon: 'contacts', screen: 'Contacts', color: '#4CAF50' },
    { title: 'Tarefas', icon: 'assignment', screen: 'Tasks', color: '#FF9800' },
    { title: 'Lembretes', icon: 'alarm', screen: 'Reminders', color: '#9C27B0' },
    { title: 'Notas', icon: 'note', screen: 'Notes', color: '#F44336' },
    { title: 'Dashboard', icon: 'dashboard', screen: 'Dashboard', color: '#607D8B' },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Agenda Inteligente</Text>
      <Text style={styles.subtitle}>Organize sua vida de forma inteligente</Text>
      
      <View style={styles.grid}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.menuItem, { backgroundColor: item.color }]}
            onPress={() => navigation.navigate(item.screen)}
          >
            <Icon name={item.icon} size={40} color="white" />
            <Text style={styles.menuText}>{item.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    color: '#666',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  menuItem: {
    width: '48%',
    height: 120,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  menuText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 8,
  },
});

