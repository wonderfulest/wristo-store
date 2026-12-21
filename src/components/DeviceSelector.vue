<template>
  <WristoDialog sheet
    v-model="visible"
    :title="t('device.select')"
    width="min(880px, 95vw)"
    :before-close="handleClose"
    class="device-selector-dialog"
  >
    <div class="device-selector-content">
      <!-- Search Bar -->
      <div v-if="!loading && !loadFailed" class="search-row">
        <el-input
          v-model="query"
          :placeholder="t('device.searchModel')"
          :aria-label="t('device.searchModel')"
          size="large"
          clearable
          :prefix-icon="Search"
          class="search-input xl"
        />
      </div>
      <!-- Loading State -->
      <div v-if="loading" class="loading-container">
        <el-icon class="is-loading"><Loading /></el-icon>
        <span>{{ t('device.loading') }}</span>
      </div>
      
      <div v-else-if="loadFailed" class="empty-state" role="alert">
        <p>{{ t('device.loadFailed') }}</p>
        <el-button @click="loadDeviceList">{{ t('device.retry') }}</el-button>
      </div>

      <!-- Device List -->
      <div v-else-if="filteredDevices.length > 0" class="device-list">
        <div
          v-for="device in filteredDevices"
          :key="device.displayKey"
          class="device-item"
          :class="{ selected: selectedDeviceKey === device.displayKey }"
          role="button" tabindex="0"
          :aria-pressed="selectedDeviceKey === device.displayKey"
          @keydown.enter.prevent="selectDevice(device)"
          @keydown.space.prevent="selectDevice(device)"
          @click="selectDevice(device)"
        >
          <div class="device-avatar">
            <img v-if="device.imageUrl" :src="device.imageUrl" :alt="device.displayName" />
            <WatchIcon v-else class="device-fallback" />
          </div>
          <div class="device-info">
            <div class="device-name">{{ device.displayName }}</div>
            <span v-if="device.displayKey === currentKey" class="current-label">{{ t('device.current') }}</span>
            <div v-else-if="device.deviceFamily" class="device-family">{{ device.deviceFamily }}</div>
          </div>
          <div class="device-check">
            <el-icon v-if="selectedDeviceKey === device.displayKey" class="check-icon"><Check /></el-icon>
          </div>
        </div>
      </div>
      
      <!-- Empty State -->
      <div v-else class="empty-state">
        <el-icon class="empty-icon"><Warning /></el-icon>
        <p>{{ t('device.noMatch') }}</p>
        <el-button v-if="query" link type="primary" @click="query = ''">{{ t('device.clearSearch') }}</el-button>
      </div>

    </div>
    <template v-if="selectedDevice" #footer>
      <el-button class="confirm-device" type="primary" :loading="confirmLoading" @click="confirmSelection">
        {{ t('device.confirm') }} · {{ selectedDevice.displayName }}
      </el-button>
    </template>
  </WristoDialog>
</template>

<script setup lang="ts">
import { ElButton, ElIcon, ElInput } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/input/style/css'
import WristoDialog from "@/components/overlay/WristoDialog.vue"
import { ref, watch, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/i18n'
import { ElMessage } from 'element-plus'
import WatchIcon from './WatchIcon.vue'
import { Loading, Check, Warning, Search } from '@element-plus/icons-vue'
import { getDeviceList, getDeviceDetail } from '@/api/device'
import { bindDevice } from '@/api/user'
import { useUserStore } from '@/store/user'
import { matchesDeviceSearch } from '@/utils/deviceSearch'
import { selectedDevice as sharedDevice } from '@/composables/selectedDevice'
import type { GarminDeviceBaseVO, GarminDeviceVO } from '@/api/device'

interface Props {
  modelValue: boolean
}

interface Emits {
  (e: 'update:modelValue', value: boolean): void
  (e: 'device-selected', device: GarminDeviceVO): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()
const userStore = useUserStore()
const route = useRoute()
const { t } = useI18n()

const visible = ref(false)
const loading = ref(false)
const loadFailed = ref(false)
const confirmLoading = ref(false)
const deviceList = ref<GarminDeviceBaseVO[]>([])
const selectedDevice = ref<DisplayGarminDeviceBaseVO | null>(null)
const selectedDeviceKey = computed(() => selectedDevice.value?.displayKey || null)
const query = ref('')
interface DisplayGarminDeviceBaseVO extends GarminDeviceBaseVO {
  displayKey: string
  originalDisplayName: string
}

const displayDevices = computed(() => {
  return deviceList.value.flatMap(expandDeviceDisplayNames)
})

const currentKey = computed(() => {
  const current = sharedDevice.value ?? userStore.userInfo?.device
  if (!current) return
  const matches = displayDevices.value.filter(d => d.deviceId === current.deviceId)
  return (matches.find(d => d.displayName === current.displayName) ?? matches[0])?.displayKey
})

// Filtered list by fuzzy query
const filteredDevices = computed(() => {
  const results = displayDevices.value.filter(d =>
    matchesDeviceSearch(d.displayName, d.deviceFamily || '', query.value),
  )
  const key = currentKey.value
  const index = key ? results.findIndex(d => d.displayKey === key) : -1
  if (index > 0) results.unshift(...results.splice(index, 1))
  return results
})

// Watch for prop changes
watch(() => props.modelValue, (newValue) => {
  visible.value = newValue
  if (newValue) {
    loadDeviceList()
  }
})

// Watch for visible changes
watch(visible, (newValue) => {
  emit('update:modelValue', newValue)
  if (!newValue) {
    // Reset state when dialog closes
    selectedDevice.value = null
    query.value = ''
  }
})

// Load device list
const loadDeviceList = async () => {
  loading.value = true
  loadFailed.value = false
  try {
    const devices = await getDeviceList()
    deviceList.value = devices
  } catch (error) {
    console.error('Failed to load device list:', error)
    loadFailed.value = true
  } finally {
    loading.value = false
  }
}

// Select device
const selectDevice = (device: DisplayGarminDeviceBaseVO) => {
  if (!confirmLoading.value) selectedDevice.value = device
}

// Confirm selection
const confirmSelection = async () => {
  if (!selectedDevice.value || confirmLoading.value) return
  
  confirmLoading.value = true
  try {
    const selected = selectedDevice.value
    // Get device details
    const deviceDetail = await getDeviceDetail(selected.id)
    const displayDeviceDetail = {
      ...deviceDetail,
      displayName: selected.displayName
    }
    
    // Save to localStorage
    sharedDevice.value = { ...displayDeviceDetail, deviceFamily: displayDeviceDetail.deviceFamily ?? null }
    try { localStorage.setItem('selectedDevice', JSON.stringify(displayDeviceDetail)) }
    catch { /* Keep the selection in memory when storage is disabled. */ }

    console.log('Device selected:', displayDeviceDetail)
    // If user is logged in, bind device on server side
    if (userStore.userInfo && displayDeviceDetail?.deviceId) {
      console.log('Binding device for current user:', displayDeviceDetail.deviceId)
      try {
        await bindDevice({ deviceId: String(displayDeviceDetail.deviceId) })
        // After binding, refresh local user info so watchModel / deviceId stays in sync
        await userStore.getUserInfo()
      } catch (e) {
        console.error('Failed to bind device for current user:', e)
        // 轻量提示，不打断本地选择流程
        ElMessage.error(t('device.bindFailed'))
      }
    }
    
    // Emit selection event
    emit('device-selected', displayDeviceDetail)
    
    // Close dialog
    handleClose()
    
    ElMessage.success(t('device.selected'))
    const page = String(route.name).replace(/Localized$/, '')
    if (!['home', 'product-detail', 'Explore', 'UserProfile'].includes(page)) window.location.reload()
  } catch (error) {
    console.error('Failed to get device details:', error)
    ElMessage.error(t('device.detailFailed'))
  } finally {
    confirmLoading.value = false
  }
}

// Handle dialog close
const handleClose = () => {
  visible.value = false
}

function expandDeviceDisplayNames(device: GarminDeviceBaseVO): DisplayGarminDeviceBaseVO[] {
  const displayNames = splitDeviceDisplayName(device.displayName)
  return displayNames.map((displayName, index) => ({
    ...device,
    displayName,
    originalDisplayName: device.displayName,
    displayKey: `${device.id}:${index}:${displayName}`
  }))
}

function splitDeviceDisplayName(displayName: string): string[] {
  const parts = displayName.split('/').map(part => part.trim()).filter(Boolean)
  if (parts.length <= 1) return [displayName]

  const prefix = inferDeviceDisplayPrefix(parts[0])
  return parts.map((part, index) => {
    if (index === 0 || !prefix || part.startsWith(prefix)) return part
    return `${prefix} ${part}`
  })
}

function inferDeviceDisplayPrefix(firstPart: string): string {
  const closingParenIndex = firstPart.lastIndexOf(')')
  if (closingParenIndex >= 0 && closingParenIndex < firstPart.length - 1) {
    return firstPart.slice(0, closingParenIndex + 1).trim()
  }

  const familyMatch = firstPart.match(/^(MARQ|Forerunner|fēnix|fenix|epix|Venu|vívoactive|vivoactive|Instinct|Approach|Descent|Enduro|tactix|quatix|D2)\b/i)
  return familyMatch?.[0] || ''
}

watch(query, () => { selectedDevice.value = null })
</script>

<style scoped>
.confirm-device { width:100%; white-space:normal; height:auto; }

.device-selector-content {
  min-height: 0;
  max-height: 54dvh;
  display: flex;
  flex-direction: column;
  overflow-x: hidden;

}

.search-row {
  position: sticky;
  top: 0;
  z-index: 2;
  padding-bottom: 12px;
  background: var(--color-surface);
}

.search-input :deep(.el-input__wrapper) {
  border-radius: 12px;
  background: #f5f8f7;
  box-shadow: inset 0 0 0 1px #dce7e4;
}
.search-input :deep(.el-input__wrapper.is-focus) {
  background: white;
  box-shadow: inset 0 0 0 2px var(--color-brand);
}

/* XL visual size for search input */
.search-input.xl :deep(.el-input__wrapper) {
  height: 48px;
  padding: 0 14px;

}
.search-input.xl :deep(.el-input__inner) {
  font-size: 16px;
  line-height: 48px;
}
.search-input.xl :deep(.el-input__prefix-inner .el-icon) {
  border-radius: 12px;
  font-size: 20px;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  gap: 12px;
  color: #6b7280;
}

.loading-container .el-icon {
  font-size: 32px;
}

.device-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding: 2px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.device-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--color-line);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: var(--el-bg-color, #fff);
  min-width: 0;
}

.device-item:hover {
  border-color: var(--dialog-primary);
  background: #e9f6f3;
}

.device-item.selected {
  border-color: var(--dialog-primary);
  background: #e9f6f3;
  box-shadow: inset 0 0 0 1px var(--dialog-primary);
}

.device-avatar {
  width: 44px;
  height: 44px;
  aspect-ratio: 1 / 1;
  border-radius: 12px;
  overflow: visible;
  background: #f5f8f7;
  border: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 44px;
}

.device-avatar img {
  width: 100%;
  height: 100%;
  aspect-ratio: 1 / 1;
  object-fit: contain;
  padding: 4px;
  display: block;
  background: transparent;
}

.device-fallback {
  color: var(--color-brand);
}
.current-label {
  color: var(--color-brand);
  font-size: 12px;
  font-weight: 600;
}
.device-item:focus-visible {
  outline: 2px solid var(--color-brand);
}
.empty-state {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 36px 0;
  color: var(--color-muted);
}
.device-item.selected .device-check {
  background: var(--color-brand);
  color: white;
  border-radius: 50%;
}

.device-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.device-name {
  font-size: 1rem;
  color: #1f2937;
  font-weight: 600;
  line-height: 1.2;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.device-family {
  font-size: 0.875rem;
  color: #6b7280;
  font-weight: 400;
  line-height: 1.25;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.device-check {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (max-width: 640px) {
  .device-list {
    grid-template-columns: 1fr;
  }
}

@media (min-width: 1024px) {
  .device-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
