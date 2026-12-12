import { ref } from 'vue'
import type { GarminDeviceVO } from '@/types'

function readDevice(): GarminDeviceVO | null {
  try { return JSON.parse(localStorage.getItem('selectedDevice') || 'null') }
  catch { return null }
}

export const selectedDevice = ref(readDevice())
