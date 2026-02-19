import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from 'react-native';
import {
  Users,
  QrCode,
  Search,
  CheckCircle,
  X as XIcon,
  Play,
  Square,
  Clock,
} from 'lucide-react-native';
import useStore from '../store';
import QRScanner from '../components/QRScanner';
import Toast from 'react-native-toast-message';
import { colors, shadow } from '../styles/theme';

const AttendanceMarking = () => {
  const {
    user,
    activeSession,
    sessionStudents,
    attendanceRecords,
    lastSyncTime,
    startAttendanceSession,
    endAttendanceSession,
    toggleAttendance,
    markAttendanceByQR,
    getClasses,
    hydrateActiveSession,
  } = useStore();

  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [sessionType, setSessionType] = useState('morning');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [hasShownEmpty, setHasShownEmpty] = useState(false);

  // Auto-detect session type based on time
  useEffect(() => {
    const hour = new Date().getHours();
    // Morning: 6 AM - 12 PM, Afternoon: 12 PM onwards
    const type = hour < 12 ? 'morning' : 'afternoon';
    setSessionType(type);
  }, []);

  // Load classes on mount
  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (activeSession?.sessionId) {
      setHasShownEmpty(false);
    }
  }, [activeSession?.sessionId]);

  useEffect(() => {
    const loadActiveSession = async () => {
      if (!activeSession?.sessionId || !activeSession?.classId) return;
      if (sessionStudents.length > 0) return;

      const result = await hydrateActiveSession(activeSession.sessionId, activeSession.classId);
      if (result.success && result.students.length === 0 && !hasShownEmpty) {
        Toast.show({
          type: 'info',
          text1: 'No students found',
          text2: 'Sync data or check class assignments',
        });
        setHasShownEmpty(true);
      }
    };

    loadActiveSession();
  }, [
    activeSession?.sessionId,
    activeSession?.classId,
    sessionStudents.length,
    lastSyncTime,
    hydrateActiveSession,
    hasShownEmpty
  ]);

  useEffect(() => {
    if (!activeSession?.classId || selectedClass) return;
    const matched = classes.find(cls => cls.classId === activeSession.classId);
    if (matched) {
      setSelectedClass(matched);
    }
  }, [activeSession?.classId, classes, selectedClass]);


  const loadClasses = async () => {
    try {
      setLoading(true);
      const classesData = await getClasses();
      
      // Filter to assigned classes for teachers
      const filteredClasses = user?.assignedClasses?.length > 0
        ? classesData.filter(c => user.assignedClasses.includes(c.classId))
        : classesData;

      setClasses(filteredClasses);

      // Auto-select if only one class
      if (filteredClasses.length === 1) {
        setSelectedClass(filteredClasses[0]);
      }
    } catch (error) {
      console.error('Error loading classes:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to load classes',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadClasses();
    setRefreshing(false);
  };

  const handleStartSession = async () => {
    if (!selectedClass) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Please select a class',
      });
      return;
    }

    setStarting(true);
    try {
      const result = await startAttendanceSession(selectedClass.classId, sessionType);

      if (result.success) {
        Toast.show({
          type: 'success',
          text1: 'Session Started',
          text2: `${sessionType.charAt(0).toUpperCase() + sessionType.slice(1)} session is now active`,
        });
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: result.error || 'Failed to start session',
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to start session',
      });
    } finally {
      setStarting(false);
    }
  };

  const handleEndSession = () => {
    setShowEndConfirm(true);
  };

  const confirmEndSession = async () => {
    setEnding(true);
    try {
      const result = await endAttendanceSession();

      if (result.success) {
        Toast.show({
          type: 'success',
          text1: 'Session Ended',
          text2: 'Attendance has been saved',
        });
        setSearchQuery('');
        setShowEndConfirm(false);
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: result.error || 'Failed to end session',
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to end session',
      });
    } finally {
      setEnding(false);
    }
  };

  const handleToggleAttendance = async (studentId) => {
    if (!activeSession) return;

    try {
      const result = await toggleAttendance(studentId);

      if (!result.success) {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: result.error || 'Failed to mark attendance',
        });
      }
    } catch (error) {
      console.error('Error toggling attendance:', error);
    }
  };

  const handleQRScan = async (qrData) => {
    setIsScanning(true);

    try {
      const result = await markAttendanceByQR(qrData);

      if (result.success) {
        Toast.show({
          type: 'success',
          text1: 'Marked Present',
          text2: result.student?.name || 'Student marked present',
        });
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: result.error || 'Failed to mark attendance',
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to scan QR code',
      });
    } finally {
      setTimeout(() => {
        setIsScanning(false);
      }, 1500);
    }
  };

  const getFilteredStudents = () => {
    if (!sessionStudents || sessionStudents.length === 0) return [];

    return sessionStudents.filter(student => {
      const searchLower = searchQuery.toLowerCase();
      return (
        student.name.toLowerCase().includes(searchLower) ||
        student.rollNumber?.toLowerCase().includes(searchLower) ||
        student.uid?.toLowerCase().includes(searchLower)
      );
    });
  };

  const getAbsentStudents = () => {
    return sessionStudents.filter(
      student => attendanceRecords[student.studentId] === 'absent'
    );
  };

  const getPresentCount = () => {
    return Object.values(attendanceRecords).filter(status => status === 'present').length;
  };

  const getAbsentCount = () => {
    return Object.values(attendanceRecords).filter(status => status === 'absent').length;
  };

  const filteredStudents = getFilteredStudents();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#222831" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {!activeSession ? (
          // Session Setup
          <View style={styles.setupContainer}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Start Attendance Session</Text>

              {/* Class Selection */}
              <View style={styles.section}>
                <Text style={styles.label}>Select Class</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.classScroll}
                >
                  {classes.map((cls) => (
                    <TouchableOpacity
                      key={cls.classId}
                      style={[
                        styles.classChip,
                        selectedClass?.classId === cls.classId && styles.classChipSelected,
                      ]}
                      onPress={() => setSelectedClass(cls)}
                    >
                      <Text
                        style={[
                          styles.classChipText,
                          selectedClass?.classId === cls.classId && styles.classChipTextSelected,
                        ]}
                      >
                        {cls.name} {cls.section}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Session Type */}
              <View style={styles.section}>
                <Text style={styles.label}>Session Type (Auto-detected)</Text>
                <View style={styles.sessionTypeContainer}>
                  <View
                    style={[
                      styles.sessionTypeBadge,
                      sessionType === 'morning'
                        ? styles.sessionTypeMorning
                        : styles.sessionTypeAfternoon,
                    ]}
                  >
                    <Clock size={16} color="#fff" />
                    <Text style={styles.sessionTypeText}>
                      {sessionType.charAt(0).toUpperCase() + sessionType.slice(1)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Start Button */}
              <TouchableOpacity
                style={[
                  styles.startButton,
                  (!selectedClass || starting) && styles.startButtonDisabled,
                ]}
                onPress={handleStartSession}
                disabled={!selectedClass || starting}
              >
                {starting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Play size={20} color="#fff" />
                    <Text style={styles.startButtonText}>Start Session</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          // Active Session
          <View style={styles.activeSessionContainer}>
            {/* Session Info Card */}
            <View style={styles.card}>
              <View style={styles.sessionHeader}>
                <View>
                  <Text style={styles.sessionTitle}>Active Session</Text>
                  <Text style={styles.sessionSubtitle}>
                    {selectedClass?.name} {selectedClass?.section} - {sessionType}
                  </Text>
                </View>
                <View
                  style={[
                    styles.sessionBadge,
                    styles.sessionBadgeActive,
                  ]}
                >
                  <Text style={styles.sessionBadgeText}>LIVE</Text>
                </View>
              </View>

              {/* Stats */}
              <View style={styles.statsContainer}>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{sessionStudents.length}</Text>
                  <Text style={styles.statLabel}>Total</Text>
                </View>
                <View style={[styles.statCard, styles.statCardSuccess]}>
                  <Text style={[styles.statValue, styles.statValueSuccess]}>
                    {getPresentCount()}
                  </Text>
                  <Text style={styles.statLabel}>Present</Text>
                </View>
                <View style={[styles.statCard, styles.statCardDanger]}>
                  <Text style={[styles.statValue, styles.statValueDanger]}>
                    {getAbsentCount()}
                  </Text>
                  <Text style={styles.statLabel}>Absent</Text>
                </View>
              </View>

              {/* QR Scanner Button */}
              <TouchableOpacity
                style={styles.scanButton}
                onPress={() => setShowScanner(true)}
              >
                <QrCode size={20} color="#fff" />
                <Text style={styles.scanButtonText}>Scan QR Code</Text>
              </TouchableOpacity>

              {/* End Session Button */}
              <TouchableOpacity
                style={styles.endButton}
                onPress={handleEndSession}
                disabled={ending}
              >
                {ending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Square size={20} color="#fff" />
                    <Text style={styles.endButtonText}>End Session</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* Students List */}
            <View style={styles.card}>
              <View style={styles.studentsHeader}>
                <View style={styles.studentsTitle}>
                  <Users size={20} color={colors.primaryDark} />
                  <Text style={styles.studentsTitleText}>
                    Students ({filteredStudents.length})
                  </Text>
                </View>

                {/* Search */}
                <View style={styles.searchContainer}>
                  <Search size={16} color={colors.muted} style={styles.searchIcon} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search students..."
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                </View>
              </View>

              {/* Student List */}
              <View style={styles.studentsList}>
                {filteredStudents.map((student) => {
                  const status = attendanceRecords[student.studentId] || 'absent';
                  const isPresent = status === 'present';

                  return (
                    <TouchableOpacity
                      key={student.studentId}
                      style={styles.studentItem}
                      onPress={() => handleToggleAttendance(student.studentId)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.studentInfo}>
                        <View style={styles.studentAvatar}>
                          <Text style={styles.studentAvatarText}>
                            {student.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.studentDetails}>
                          <Text style={styles.studentName}>{student.name}</Text>
                          <Text style={styles.studentRoll}>
                            Roll: {student.rollNumber || 'N/A'}
                          </Text>
                        </View>
                      </View>

                      <View
                        style={[
                          styles.statusBadge,
                          isPresent ? styles.statusBadgePresent : styles.statusBadgeAbsent,
                        ]}
                      >
                        {isPresent ? (
                          <CheckCircle size={16} color="#10b981" />
                        ) : (
                          <XIcon size={16} color="#ef4444" />
                        )}
                        <Text
                          style={[
                            styles.statusBadgeText,
                            isPresent
                              ? styles.statusBadgeTextPresent
                              : styles.statusBadgeTextAbsent,
                          ]}
                        >
                          {isPresent ? 'Present' : 'Absent'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {filteredStudents.length === 0 && (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyStateText}>No students found</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* QR Scanner Modal */}
      <QRScanner
        visible={showScanner}
        onClose={() => setShowScanner(false)}
        onScan={handleQRScan}
        isScanning={isScanning}
      />

      {/* End Session Confirmation */}
      <Modal
        visible={showEndConfirm}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEndConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Confirm Absentees</Text>
            <Text style={styles.modalSubtitle}>
              Tap a student to mark present before ending the session.
            </Text>

            <ScrollView style={styles.modalList} contentContainerStyle={styles.modalListContent}>
              {getAbsentStudents().length === 0 ? (
                <Text style={styles.modalEmptyText}>No absent students.</Text>
              ) : (
                getAbsentStudents().map((student) => (
                  <TouchableOpacity
                    key={student.studentId}
                    style={styles.modalStudentRow}
                    onPress={() => handleToggleAttendance(student.studentId)}
                  >
                    <View style={styles.modalStudentInfo}>
                      <Text style={styles.modalStudentName}>{student.name}</Text>
                      <Text style={styles.modalStudentMeta}>
                        Roll: {student.rollNumber || 'N/A'}
                      </Text>
                    </View>
                    <View style={styles.modalAbsentBadge}>
                      <Text style={styles.modalAbsentText}>Absent</Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowEndConfirm(false)}
              >
                <Text style={styles.modalCancelText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={confirmEndSession}
                disabled={ending}
              >
                {ending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalConfirmText}>End Session</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Toast */}
      <Toast />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: colors.muted,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  setupContainer: {
    flex: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    ...shadow,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 20,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  classScroll: {
    flexDirection: 'row',
  },
  classChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    marginRight: 8,
  },
  classChipSelected: {
    backgroundColor: colors.primary,
  },
  classChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  classChipTextSelected: {
    color: '#fff',
  },
  sessionTypeContainer: {
    flexDirection: 'row',
  },
  sessionTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  sessionTypeMorning: {
    backgroundColor: colors.warning,
  },
  sessionTypeAfternoon: {
    backgroundColor: colors.primary,
  },
  sessionTypeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  startButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 8,
  },
  startButtonDisabled: {
    opacity: 0.5,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  activeSessionContainer: {
    flex: 1,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  sessionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  sessionSubtitle: {
    fontSize: 14,
    color: colors.muted,
    marginTop: 4,
  },
  sessionBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  sessionBadgeActive: {
    backgroundColor: colors.success,
  },
  sessionBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.primarySoft,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  statCardSuccess: {
    backgroundColor: colors.primarySoft,
  },
  statCardDanger: {
    backgroundColor: colors.accentSoft,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  statValueSuccess: {
    color: colors.success,
  },
  statValueDanger: {
    color: colors.danger,
  },
  statLabel: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },
  scanButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 8,
    marginBottom: 12,
  },
  scanButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  endButton: {
    backgroundColor: colors.danger,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 8,
  },
  endButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  studentsHeader: {
    marginBottom: 16,
  },
  studentsTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  studentsTitleText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  searchContainer: {
    position: 'relative',
  },
  searchIcon: {
    position: 'absolute',
    left: 12,
    top: 12,
    zIndex: 1,
  },
  searchInput: {
    backgroundColor: colors.surface,
    paddingLeft: 40,
    paddingRight: 12,
    paddingVertical: 10,
    borderRadius: 8,
    fontSize: 14,
  },
  studentsList: {
    gap: 8,
  },
  studentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.surface,
    borderRadius: 8,
  },
  studentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  studentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  studentAvatarText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  studentDetails: {
    flex: 1,
  },
  studentName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  studentRoll: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusBadgePresent: {
    backgroundColor: colors.primarySoft,
  },
  statusBadgeAbsent: {
    backgroundColor: colors.accentSoft,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusBadgeTextPresent: {
    color: colors.success,
  },
  statusBadgeTextAbsent: {
    color: colors.danger,
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.muted,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginBottom: 12,
  },
  modalList: {
    maxHeight: 280,
  },
  modalListContent: {
    gap: 10,
    paddingBottom: 12,
  },
  modalStudentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: colors.bg,
    borderRadius: 10,
  },
  modalStudentInfo: {
    flex: 1,
  },
  modalStudentName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  modalStudentMeta: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  modalAbsentBadge: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  modalAbsentText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  modalEmptyText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: 12,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: colors.primarySoft,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  modalConfirmButton: {
    flex: 1,
    backgroundColor: colors.danger,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});

export default AttendanceMarking;
