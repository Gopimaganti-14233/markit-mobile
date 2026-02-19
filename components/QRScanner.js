import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Vibration,
  Dimensions,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Camera, X, Keyboard as KeyboardIcon, CheckCircle } from 'lucide-react-native';
import { colors } from '../styles/theme';

const { width } = Dimensions.get('window');
const SCAN_AREA_SIZE = width * 0.7;

const QRScanner = ({ visible, onClose, onScan, isScanning: parentIsScanning }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualUID, setManualUID] = useState('');
  const [lastScanTime, setLastScanTime] = useState(0);
  const cameraRef = useRef(null);

  const SCAN_COOLDOWN = 2000; // 2 seconds between scans

  useEffect(() => {
    if (visible && !permission?.granted) {
      requestPermission();
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      setScanned(false);
      setManualUID('');
      setShowManualEntry(false);
    }
  }, [visible]);

  const handleBarCodeScanned = ({ type, data }) => {
    const now = Date.now();
    
    // Prevent rapid re-scanning
    if (now - lastScanTime < SCAN_COOLDOWN) {
      return;
    }

    if (!scanned && !parentIsScanning) {
      setScanned(true);
      setLastScanTime(now);
      Vibration.vibrate(100);

      onScan(data);

      // Reset after cooldown
      setTimeout(() => {
        setScanned(false);
      }, SCAN_COOLDOWN);
    }
  };

  const handleManualSubmit = () => {
    if (!manualUID.trim()) {
      Alert.alert('Error', 'Please enter a valid UID');
      return;
    }

    onScan(manualUID.trim());
    setManualUID('');
    setShowManualEntry(false);
  };

  if (!permission) {
    return null;
  }

  if (!permission.granted) {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.modalContainer}>
          <View style={styles.permissionContainer}>
            <Camera size={48} color={colors.muted} />
            <Text style={styles.permissionTitle}>Camera Permission Required</Text>
            <Text style={styles.permissionText}>
              MARKIT needs camera access to scan student QR codes.
            </Text>
            <TouchableOpacity
              style={styles.permissionButton}
              onPress={requestPermission}
            >
              <Text style={styles.permissionButtonText}>Grant Permission</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
            >
              <Text style={styles.closeButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.headerButton}>
            <X size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scan QR Code</Text>
          <TouchableOpacity
            onPress={() => setShowManualEntry(true)}
            style={styles.headerButton}
          >
            <KeyboardIcon size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Camera View */}
        <View style={styles.cameraContainer}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="back"
            onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
            barcodeScannerSettings={{
              barcodeTypes: ['qr'],
            }}
          />

          {/* Scan Area Overlay */}
          <View style={styles.overlay}>
            <View style={styles.scanArea}>
              {/* Corner Brackets */}
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />

              {/* Scanning Line */}
              {!scanned && <View style={styles.scanLine} />}

              {/* Success Indicator */}
              {scanned && (
                <View style={styles.successIndicator}>
                  <CheckCircle size={48} color="#10b981" />
                  <Text style={styles.successText}>Scanned!</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Instructions */}
        <View style={styles.instructions}>
          <Text style={styles.instructionTitle}>
            {scanned ? 'Processing...' : 'Position QR code within the frame'}
          </Text>
          <Text style={styles.instructionText}>
            The QR code will be scanned automatically
          </Text>
        </View>

        {/* Manual Entry Modal */}
        <Modal
          visible={showManualEntry}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setShowManualEntry(false)}
        >
          <View style={styles.manualEntryOverlay}>
            <View style={styles.manualEntryContainer}>
              <Text style={styles.manualEntryTitle}>Enter Student UID</Text>
              <Text style={styles.manualEntrySubtitle}>
                Manually enter the student UID if QR scan is not working
              </Text>

              <TextInput
                style={styles.manualEntryInput}
                placeholder="STU-XXXXX-XXXXX"
                value={manualUID}
                onChangeText={setManualUID}
                autoCapitalize="characters"
                autoCorrect={false}
                autoFocus={true}
              />

              <View style={styles.manualEntryButtons}>
                <TouchableOpacity
                  style={[styles.manualEntryButton, styles.manualEntryCancelButton]}
                  onPress={() => {
                    setManualUID('');
                    setShowManualEntry(false);
                  }}
                >
                  <Text style={styles.manualEntryCancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.manualEntryButton, styles.manualEntrySubmitButton]}
                  onPress={handleManualSubmit}
                >
                  <Text style={styles.manualEntrySubmitText}>Submit</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    width: width * 0.85,
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  permissionText: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: 24,
  },
  permissionButton: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    width: '100%',
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  closeButton: {
    marginTop: 12,
    padding: 12,
  },
  closeButtonText: {
    color: colors.muted,
    fontSize: 14,
  },
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 16,
    backgroundColor: colors.primaryDark,
  },
  headerButton: {
    padding: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanArea: {
    width: SCAN_AREA_SIZE,
    height: SCAN_AREA_SIZE,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderColor: '#fff',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
  },
  scanLine: {
    width: '100%',
    height: 2,
    backgroundColor: '#10b981',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  successIndicator: {
    alignItems: 'center',
    gap: 8,
  },
  successText: {
    color: '#10b981',
    fontSize: 18,
    fontWeight: '600',
  },
  instructions: {
    padding: 24,
    backgroundColor: colors.primaryDark,
  },
  instructionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  instructionText: {
    color: colors.muted,
    fontSize: 14,
    textAlign: 'center',
  },
  manualEntryOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  manualEntryContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: width * 0.85,
  },
  manualEntryTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  manualEntrySubtitle: {
    fontSize: 14,
    color: colors.muted,
    marginBottom: 20,
  },
  manualEntryInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  manualEntryButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  manualEntryButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  manualEntryCancelButton: {
    backgroundColor: colors.bg,
  },
  manualEntryCancelText: {
    color: colors.muted,
    fontSize: 16,
    fontWeight: '600',
  },
  manualEntrySubmitButton: {
    backgroundColor: colors.primaryDark,
  },
  manualEntrySubmitText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default QRScanner;
