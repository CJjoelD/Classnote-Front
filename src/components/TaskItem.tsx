import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Task } from '../types';
import { useTheme } from '../context/ThemeContext';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onEdit?: (task: Task) => void;
  onDelete?: (id: string) => void;
}

export const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onEdit, onDelete }) => {
  const { colors, isDark } = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onToggle(task.id)}
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderColor: colors.borderCard,
        },
        task.isCompleted && (isDark ? styles.completedContainerDark : styles.completedContainerLight)
      ]}
    >
      <View style={styles.leftSection}>
        {/* Spotify Circle Checkbox */}
        <View
          style={[
            styles.checkbox,
            task.isCompleted
              ? { borderColor: colors.accent, backgroundColor: colors.accent }
              : { borderColor: colors.textMuted, backgroundColor: 'transparent' },
          ]}
        >
          {task.isCompleted && (
            <Ionicons name="checkmark" size={14} color={isDark ? '#121212' : '#FFFFFF'} />
          )}
        </View>

        <View style={styles.textContainer}>
          <Text
            style={[
              styles.title,
              { color: colors.text },
              task.isCompleted && styles.titleCompleted,
            ]}
          >
            {task.title}
          </Text>
          <Text style={[styles.dueDate, { color: colors.textMuted }]}>
            Entrega: {task.dueDate}
          </Text>
        </View>
      </View>

      {/* Right side status badges */}
      <View style={styles.rightSection}>
        {task.isUrgent && !task.isCompleted && (
          <View style={styles.urgentBadge}>
            <Text style={styles.urgentText}>Urgente</Text>
          </View>
        )}

        {onEdit && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={(e) => {
              e.stopPropagation();
              onEdit(task);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="pencil-outline" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}

        {onDelete && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={(e) => {
              e.stopPropagation();
              onDelete(task.id);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="trash-outline" size={18} color="#FF3333" />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    padding: 14,
    marginVertical: 6,
    borderWidth: 1,
  },
  completedContainerDark: {
    borderColor: '#1D2820', // Muted green border
    opacity: 0.7,
  },
  completedContainerLight: {
    borderColor: '#D4EDDA',
    opacity: 0.7,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11, // Perfect circle checkbox
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1.5,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  titleCompleted: {
    color: '#A7A7A7',
    textDecorationLine: 'line-through', // Line through completed items
  },
  dueDate: {
    fontSize: 12,
    marginTop: 2,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  urgentBadge: {
    backgroundColor: '#FFA000', // Amber/gold urgent color
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  urgentText: {
    color: '#121212',
    fontSize: 10,
    fontWeight: 'bold',
  },
  actionButton: {
    padding: 6,
    marginLeft: 8,
  },
});

