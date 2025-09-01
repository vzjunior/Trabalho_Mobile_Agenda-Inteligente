import React, { useState, useEffect, useContext, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Platform } from 'react-native';
import { TextInput, Button, Card, Title, Paragraph, Switch, Portal, Modal, FAB } from 'react-native-paper';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import CalendarPicker from 'react-native-calendar-picker';
import moment from 'moment';
import axios from 'axios';
import { EventContext } from '../EventContext';

const schema = yup.object().shape({
  name: yup.string().required('Nome do evento é obrigatório').min(3, 'Nome deve ter pelo menos 3 caracteres'),
  description: yup.string().required('Descrição é obrigatória').min(5, 'Descrição deve ter pelo menos 5 caracteres'),
  location: yup.string().required('Local é obrigatório'),
  time: yup.string().required('Hora é obrigatória').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Formato de hora inválido (HH:MM)'),
  priority: yup.string().required('Prioridade é obrigatória'),
});

export default function EventsScreen() {
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [date, setDate] = useState(new Date());
  const [weather, setWeather] = useState('');
  const [isImportant, setIsImportant] = useState(false);
  const { events, addEvent, updateEvent, deleteEvent, loadEvents } = useContext(EventContext);

  const { control, handleSubmit, formState: { errors }, reset, setValue } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      location: '',
      time: '',
      priority: 'media',
    }
  });

  // Carrega eventos ao montar
  useEffect(() => {
    loadEvents();
    getWeather(date);
  }, []);

  // Atualiza clima ao mudar data
  useEffect(() => {
    getWeather(date);
  }, [date]);

  // Filtra eventos do dia selecionado
  const selectedEvents = useMemo(() => {
    return events.filter(ev =>
      moment(ev.date, 'YYYY-MM-DD').isSame(moment(date), 'day')
    );
  }, [events, date]);

  const getWeather = async (selectedDate) => {
    try {
      const noonDate = moment(selectedDate).set({ hour: 12, minute: 0, second: 0, millisecond: 0 });
      const isoDate = noonDate.format('YYYY-MM-DD');
      const response = await axios.get('https://api.open-meteo.com/v1/forecast', {
        params: {
          latitude: -28.68,
          longitude: -49.37,
          hourly: 'temperature_2m,precipitation,precipitation_probability',
          start_date: isoDate,
          end_date: isoDate,
          timezone: 'America/Sao_Paulo',
        },
      });

      const hours = response.data.hourly?.time || [];
      let hourIndex = hours.findIndex(h => h.endsWith('T12:00'));
      if (hourIndex === -1) hourIndex = hours.findIndex(h => h.endsWith('T15:00'));
      if (hourIndex === -1) hourIndex = hours.findIndex(h => h.endsWith('T09:00'));
      if (hourIndex === -1) hourIndex = 0;

      const temperature = response.data.hourly?.temperature_2m?.[hourIndex];
      const precipitation = response.data.hourly?.precipitation?.[hourIndex];
      const precipitationProb = response.data.hourly?.precipitation_probability?.[hourIndex];

      let weatherText = temperature !== undefined ? `${temperature}°C` : 'Indisponível';
      if (precipitation !== undefined && precipitation > 0) {
        weatherText += ' | Chuva prevista';
      } else if (precipitationProb !== undefined && precipitationProb > 50) {
        weatherText += ' | Alta chance de chuva';
      } else {
        weatherText += ' | Sem chuva prevista';
      }
      setWeather(weatherText);
    } catch (error) {
      setWeather('Indisponível');
    }
  };

  const onSubmit = async (data) => {
    try {
      const eventData = {
        ...data,
        date: moment(date).format('YYYY-MM-DD'),
        weather,
        isImportant,
        id: editingEvent ? editingEvent.id : Date.now().toString(),
      };

      if (editingEvent) {
        updateEvent(eventData);
      } else {
        addEvent(eventData);
      }

      setModalVisible(false);
      reset();
      setEditingEvent(null);
      setIsImportant(false);
    } catch (error) {
      Alert.alert('Erro', 'Erro ao salvar evento');
    }
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    setValue('name', event.name);
    setValue('description', event.description);
    setValue('location', event.location);
    setValue('time', event.time);
    setValue('priority', event.priority);
    setIsImportant(event.isImportant || false);
    setDate(new Date(event.date));
    setModalVisible(true);
  };

  const handleDelete = (eventId) => {
    Alert.alert(
      'Confirmar exclusão',
      'Tem certeza que deseja excluir este evento?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir', style: 'destructive', onPress: () => deleteEvent(eventId) }
      ]
    );
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'alta': return '#f44336';
      case 'media': return '#ff9800';
      case 'baixa': return '#4caf50';
      default: return '#757575';
    }
  };

  const customDatesStyles = events.map((ev) => ({
    date: moment(ev.date, 'YYYY-MM-DD'),
    containerStyle: [],
    style: { backgroundColor: '#87cefa' },
    textStyle: { color: 'white' },
  }));

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <Text style={styles.title}>Eventos</Text>

        <View style={styles.calendarContainer}>
          <CalendarPicker
            onDateChange={(selectedDate) => setDate(selectedDate)}
            customDatesStyles={customDatesStyles}
            weekdays={['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']}
            months={['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']}
            locale="pt-br"
          />
        </View>

        <Text style={styles.weather}>Clima previsto: {weather}</Text>

        {selectedEvents.length > 0 ? selectedEvents.map((event) => (
          <Card key={event.id} style={styles.eventCard}>
            <Card.Content>
              <View style={styles.eventHeader}>
                <Title style={styles.eventTitle}>{event.name}</Title>
                <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(event.priority) }]}>
                  <Text style={styles.priorityText}>{event.priority?.toUpperCase()}</Text>
                </View>
              </View>
              <Paragraph style={styles.eventDate}>
                {moment(event.date, 'YYYY-MM-DD').format('DD/MM/YYYY')} - {event.time}
              </Paragraph>
              <Paragraph>{event.description}</Paragraph>
              <Paragraph>Local: {event.location}</Paragraph>
              <Paragraph>Clima: {event.weather}</Paragraph>
              {event.isImportant && <Text style={styles.importantLabel}>⭐ Evento Importante</Text>}
            </Card.Content>
            <Card.Actions>
              <Button onPress={() => handleEdit(event)}>Editar</Button>
              <Button onPress={() => handleDelete(event.id)} textColor="#f44336">Excluir</Button>
            </Card.Actions>
          </Card>
        )) : (
          <Text style={{ textAlign: 'center', marginTop: 10 }}>Nenhum evento neste dia</Text>
        )}
      </ScrollView>

      <FAB
        style={styles.fab}
        icon="plus"
        onPress={() => {
          reset();
          setEditingEvent(null);
          setIsImportant(false);
          setModalVisible(true);
        }}
      />

      <Portal>
        <Modal visible={modalVisible} onDismiss={() => setModalVisible(false)} contentContainerStyle={styles.modal}>
          <ScrollView>
            <Text style={styles.modalTitle}>{editingEvent ? 'Editar Evento' : 'Novo Evento'}</Text>

            {/* Nome */}
            <Controller
              control={control}
              name="name"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  label="Nome do evento"
                  value={value}
                  onChangeText={onChange}
                  mode="outlined"
                  style={{ marginBottom: 10 }}
                  error={!!errors.name}
                />
              )}
            />
            {errors.name && <Text style={{ color: 'red' }}>{errors.name.message}</Text>}

            {/* Descrição */}
            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  label="Descrição"
                  value={value}
                  onChangeText={onChange}
                  mode="outlined"
                  multiline
                  style={{ marginBottom: 10 }}
                  error={!!errors.description}
                />
              )}
            />
            {errors.description && <Text style={{ color: 'red' }}>{errors.description.message}</Text>}

            {/* Local */}
            <Controller
              control={control}
              name="location"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  label="Local"
                  value={value}
                  onChangeText={onChange}
                  mode="outlined"
                  style={{ marginBottom: 10 }}
                  error={!!errors.location}
                />
              )}
            />
            {errors.location && <Text style={{ color: 'red' }}>{errors.location.message}</Text>}

            {/* Hora */}
            <Controller
              control={control}
              name="time"
              render={({ field: { onChange, value } }) => {
                const [showTimePicker, setShowTimePicker] = useState(false);

                const handleTimeChange = (event, selectedTime) => {
                  setShowTimePicker(Platform.OS === 'ios');
                  if (selectedTime) onChange(moment(selectedTime).format('HH:mm'));
                };

                return (
                  <View style={{ marginBottom: 10 }}>
                    <Button mode="outlined" onPress={() => setShowTimePicker(true)}>
                      {value ? `Hora: ${value}` : 'Selecionar Hora'}
                    </Button>
                    {showTimePicker && (
                      <DateTimePicker
                        value={value ? moment(value, 'HH:mm').toDate() : new Date()}
                        mode="time"
                        is24Hour={true}
                        display="default"
                        onChange={handleTimeChange}
                      />
                    )}
                    {errors.time && <Text style={{ color: 'red' }}>{errors.time.message}</Text>}
                  </View>
                );
              }}
            />

            {/* Prioridade */}
            <Controller
              control={control}
              name="priority"
              render={({ field: { onChange, value } }) => (
                <View style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 4, marginBottom: 10 }}>
                  <Picker selectedValue={value} onValueChange={onChange}>
                    <Picker.Item label="Baixa" value="baixa" />
                    <Picker.Item label="Média" value="media" />
                    <Picker.Item label="Alta" value="alta" />
                  </Picker>
                </View>
              )}
            />
            {errors.priority && <Text style={{ color: 'red' }}>{errors.priority.message}</Text>}

            {/* Evento importante */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <Switch value={isImportant} onValueChange={setIsImportant} />
              <Text style={{ marginLeft: 10 }}>Evento Importante</Text>
            </View>

            <Button mode="contained" onPress={handleSubmit(onSubmit)}>
              {editingEvent ? 'Atualizar Evento' : 'Adicionar Evento'}
            </Button>
          </ScrollView>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollView: { flex: 1, padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  calendarContainer: { marginBottom: 20, backgroundColor: 'white', borderRadius: 8, padding: 10 },
  weather: { fontSize: 16, marginBottom: 20, textAlign: 'center', fontWeight: 'bold' },
  eventCard: { marginBottom: 15 },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  eventTitle: { flex: 1 },
  priorityBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  priorityText: { color: 'white', fontSize: 10, fontWeight: 'bold' },
  eventDate: { color: '#666', marginBottom: 8 },
  importantLabel: { color: '#ff9800', fontWeight: 'bold', marginTop: 8 },
  fab: { position: 'absolute', margin: 16, right: 0, bottom: 0 },
  modal: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 8, maxHeight: '90%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
});
