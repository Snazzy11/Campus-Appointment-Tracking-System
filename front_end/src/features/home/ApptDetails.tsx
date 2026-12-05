import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/ThemedText';
import { Radius, Spacing } from '@/shared/constants/theme';
import { useTheme } from '@/shared/hooks/useTheme';
import { formatLongDate, formatTimeRange } from '@/shared/dates';

import { ScheduleEvent } from '../schedule/types';

type Props = {
    appointment: ScheduleEvent | null;
    onClose: () => void;
    onDelete: () => void;
    onLocation: () => void;
};

export function ApptDetails({ appointment, onClose, onDelete, onLocation 
    
}: Props) {
    const theme = useTheme();

    //dont display anything if no appointment is selected
    if (!appointment) {
        return null;
    }

    return (
    
        <Modal visible={true} transparent={true} animationType="fade" onRequestClose={onClose}>
            <View style={styles.overlay}>
            <View style={[styles.container, { backgroundColor: theme.background}]}> 
           
           {/* Header */}
           <View style={styles.header}>
            <ThemedText type="bodyBold">
                Appointment Details
            </ThemedText>

            <Pressable onPress={onClose}>
                <ThemedText>Close</ThemedText>
            </Pressable>   

           </View>
           
           {/* appt. name */}

            <ThemedText type="bodyBold">{appointment.title}</ThemedText>

            {/* full appt. info */}
            <View style={styles.information}>

                <ThemedText type="bodyBold">Date</ThemedText>
                <ThemedText>
                {formatLongDate(appointment.date)}
                </ThemedText>
                
                <ThemedText type="bodyBold">Time</ThemedText>
                
                <ThemedText>
                {(formatTimeRange(appointment.startTime, appointment.endTime))}
                </ThemedText> 
               
                <ThemedText type="bodyBold">Location</ThemedText>
                <ThemedText>
                    {appointment.location}
                </ThemedText>

                <ThemedText type="bodyBold">
                    Appointment With
                </ThemedText>
                <ThemedText>
                    {appointment.person ?? 'Not specified'}
                </ThemedText>

            </View>
    
    {/* action btns */}
    <View style={styles.buttons}> 
       
        <Pressable style={styles.deleteButton} onPress={onDelete}>
            <ThemedText style={{ color: "#B91C1C"}} >
            Delete
            </ThemedText>
        </Pressable>

        <Pressable style={styles.locationButton} onPress={onLocation}>
            <ThemedText style={{ color: "white"}}>
                See Location
            </ThemedText>
        </Pressable>    
          </View>
    </View>
    </View>
</Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: Spacing.lg,
    },

    container: {
        width: '100%',
        maxWidth: 500,
        borderRadius: Radius.card,
        padding: Spacing.xl,
        gap: Spacing.lg,
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    information: {
        gap: Spacing.sm,
    },

    buttons: {
        flexDirection: 'row',
        gap: Spacing.md,
    },

    deleteButton: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#B91C1C',
        borderRadius: Radius.card,
        padding: Spacing.md,
        alignItems: 'center',
    },

    locationButton: {
        flex: 1,
        backgroundColor: '#762438',
        borderRadius: Radius.card,
        padding: Spacing.md,
        alignItems: 'center',
    },
});

   