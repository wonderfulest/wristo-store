import { isSupportedDevice } from '@/utils/deviceSearch'
import { ref } from 'vue'
import type { GarminDeviceVO } from '@/types'

function readDevice(): GarminDeviceVO | null {
  try {
    const device = JSON.parse(localStorage.getItem('selectedDevice') || 'null')
    if (!device || isSupportedDevice(device)) return device
    localStorage.removeItem('selectedDevice')
    return null
  }
  catch { return null }
}

export const selectedDevice = ref(readDevice())
