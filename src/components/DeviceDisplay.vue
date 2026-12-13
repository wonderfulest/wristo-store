<template>
  <div class="device-display-root">
    <div class="device-display-container" :class="{ mobile: isMobile }">
      <!-- Has Device -->
      <button
        v-if="currentDevice"
        type="button"
        class="device-info selected-state"
        aria-haspopup="dialog"
        :aria-expanded="showSelector"
        :title="currentDevice.displayName"
        :aria-label="`${t('device.select')}: ${currentDevice.displayName}`"
        @click="handleSelectDevice"
      >
        <div v-if="deviceImageUrl" class="device-avatar">
          <img :src="deviceImageUrl" :alt="currentDevice.displayName" />
        </div>
        <WatchIcon v-else class="device-watch" />
        <div class="device-name" :style="{ maxWidth: props.nameMaxWidth + 'px' }">{{ currentDevice.displayName }}</div>
        <span v-if="isMobile" class="switch-label">{{ t('device.switch') }}</span>
      </button>
      
      <!-- No Device -->
      <button
        v-else type="button" class="device-info no-device"
        aria-haspopup="dialog"
        :aria-expanded="showSelector"
        :aria-label="t('device.select')"
        @click="handleSelectDevice"
      >
        <WatchIcon class="device-watch" />
        <div class="device-name" :style="{ maxWidth: props.nameMaxWidth + 'px' }">{{ t('device.select') }}</div>
      </button>
    </div>
    
    <!-- Device Selector Modal -->
    <DeviceSelector 
      v-model="showSelector" 
      @device-selected="onDeviceSelected"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import type { GarminDeviceVO } from '@/types'
import WatchIcon from './WatchIcon.vue'
import DeviceSelector from './DeviceSelector.vue'
import { getDeviceList, type GarminDeviceBaseVO, type GarminDeviceVO as ApiGarminDeviceVO } from '@/api/device'
import { useI18n } from '@/i18n'

interface Props {
  selectedDevice?: GarminDeviceVO | null
  isMobile?: boolean
  showWhenEmpty?: boolean
  nameMaxWidth?: number
  promptWhenEmpty?: boolean
}

interface Emits {
  (e: 'select-device'): void
  (e: 'device-selected', device: GarminDeviceVO): void
}

const props = withDefaults(defineProps<Props>(), {
  selectedDevice: null,
  isMobile: false,
  showWhenEmpty: true,
  nameMaxWidth: 120,
  promptWhenEmpty: false
})

const emit = defineEmits<Emits>()
const { t } = useI18n()

const userStore = useUserStore()
const showSelector = ref(false)
// Resolve saved selections against the current catalog so old JPG URLs migrate.
const artworkDevices = ref<GarminDeviceBaseVO[]>([])
onMounted(async () => {
  try { artworkDevices.value = await getDeviceList() } catch { /* Keep existing image when offline. */ }
})
const deviceImageUrl = computed(() => artworkDevices.value.find(item => item.deviceId === currentDevice.value?.deviceId)?.imageUrl || currentDevice.value?.imageUrl)

const localSelectedDevice = ref<GarminDeviceVO | null>(null)

// Load device from localStorage on mount
onMounted(() => {
  loadDeviceFromStorage()
  // Only the header's primary instance prompts; its dialog also works on mobile.
  if (props.promptWhenEmpty && !currentDevice.value) {
    showSelector.value = true
  }
})

// Load device from localStorage
const loadDeviceFromStorage = () => {
  try {
    const stored = localStorage.getItem('selectedDevice')
    if (stored) {
      localSelectedDevice.value = JSON.parse(stored)
    }
  } catch (error) {
    console.error('Failed to load device from localStorage:', error)
  }
}

// Current device computed property
const currentDevice = computed(() => {
  // Priority 1: User selected device (passed as prop)
  if (props.selectedDevice) {
    return props.selectedDevice
  }
  
  // Priority 2: Device from localStorage
  if (localSelectedDevice.value) {
    return localSelectedDevice.value
  }
  
  // Priority 3: User's device from profile (if logged in)
  if (userStore.userInfo?.device) {
    return userStore.userInfo.device
  }
  
  return null
})

// Handle select device click
const handleSelectDevice = () => {
  showSelector.value = true
  emit('select-device')
}

// Handle device selection from modal
const onDeviceSelected = (device: ApiGarminDeviceVO) => {
  localSelectedDevice.value = device as unknown as GarminDeviceVO
  showSelector.value = false
  
  // Emit device selected event
  emit('device-selected', device as unknown as GarminDeviceVO)
}

// Expose current device for parent components
defineExpose({
  currentDevice
})
</script>

<style scoped>
/* Desktop Device Display */
.device-display-root {
  display: inline-flex;
  max-width: 100%;
}

.device-display-container {
  display: flex;
  align-items: center;
  max-width: 100%;
}

.device-info {
  appearance: none;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 6px 12px;
  background: var(--el-bg-color, #fff);
  border: 1px solid var(--color-line);
  border-radius: 999px;
  box-shadow: var(--shadow-sm);
  transition: all 0.2s ease;
  max-width: 100%;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.device-info.selected-state {
  cursor: pointer;
}

.device-info:hover {
  border-color: rgba(15, 107, 104, 0.22);
  box-shadow: 0 8px 18px rgba(17, 24, 39, 0.08);
}

.device-info:focus-visible {
  outline: none;
  border-color: var(--color-brand);
  box-shadow: var(--focus-ring);
}

.device-avatar {
  width: 26px;
  height: 26px;
  aspect-ratio: 1 / 1;
  border-radius: 0;
  overflow: visible;
  background: transparent;
  border: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 26px;
}

.device-avatar img {
  width: 100%;
  height: 100%;
  aspect-ratio: 1 / 1;
  object-fit: contain;
  padding: 2px;
  display: block;
  background: transparent;
}

.device-watch {
  flex: none;
  color: var(--color-brand);
}

.device-name {
  font-size: 0.85rem;
  color: var(--color-ink);
  font-weight: 500;
  line-height: 1.25;
  min-width: 0;
  white-space: normal;
  overflow-wrap: anywhere;
  word-break: break-word;
}

/* No Device State */
.device-info.no-device {
  cursor: pointer;
  border-color: var(--color-line);
  background: var(--color-surface-soft);
  transition: all 0.2s ease;
}

.device-info.no-device:hover {
  border-color: rgba(15, 107, 104, 0.24);
  background: var(--color-brand-soft);
  box-shadow: 0 8px 18px rgba(15, 107, 104, 0.1);
}

.device-info.no-device .device-name {
  color: var(--color-muted);
  font-weight: 400;
}

.device-info.no-device:hover .device-name {
  color: var(--color-brand);
  font-weight: 500;
}

/* Mobile Device Display */
.device-display-container.mobile,
.device-display-root:has(.mobile) {
  width: 100%;
}
.device-display-container.mobile .device-info {
  width: 100%;
  min-height: 56px;
  gap: 10px;
  padding: 8px 16px;
  background: #e6f6f2;
  border: none;
  border-radius: 16px;
  box-shadow: none;
  color: #006c60;
}
.mobile .device-info::after {
  content: '';
  margin-left: auto;
  width: 7px;
  height: 7px;
  flex: none;
  border: solid currentColor;
  border-width: 1px 1px 0 0;
  transform: rotate(45deg);
}
.mobile .selected-state::after {
  margin-left: 0;
}
.mobile .device-watch {
  width: 24px;
  height: 24px;
}
.mobile .device-info .device-name {
  color: inherit;
  font-size: 15px;
  font-weight: 600;
  text-align: left;
}
.switch-label {
  margin-left: auto;
  font-size: 12px;
  color: #376e67;
}
</style>
