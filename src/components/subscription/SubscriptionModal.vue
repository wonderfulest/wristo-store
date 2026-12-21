<template>
  <WristoDialog sheet
    v-model="visible"
    title="Unlock Premium Access"
    width="520px"
    class="subscription-modal"
    @closed="handleClosed"
  >
    <!-- Content -->
    <div class="modal-content">
      <SubscriptionCard @subscribe="handleSubscribe" />
      
      <div class="features-grid">
        <div v-for="(feature, index) in features" :key="index" class="feature-item">
          <div class="feature-icon">{{ feature.icon }}</div>
          <div class="feature-text">
            <h4 class="feature-title">{{ feature.title }}</h4>
            <p class="feature-description">{{ feature.description }}</p>
          </div>
        </div>
      </div>
      
      <div class="security-note">
        <el-icon><Lock /></el-icon>
        <span>Secure payment · Encrypted connection</span>
      </div>
    </div>
    
    <!-- Footer -->
    <template #footer v-if="!isMobile">
      <div class="modal-footer">
        <button class="secondary-button" @click="closeModal">
          Maybe later
        </button>
      </div>
    </template>
    
    <!-- Checkout Modal -->
    <SubscriptionCheckoutModal 
      v-model="showCheckoutModal"
      :is-mobile="isMobile"
      @success="handleSubscriptionSuccess"
      @cancel="handleSubscriptionCancel"
    />
  </WristoDialog>
</template>

<script setup lang="ts">
import { ElIcon } from 'element-plus'
import 'element-plus/es/components/icon/style/css'
import WristoDialog from "@/components/overlay/WristoDialog.vue"
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { Lock } from '@element-plus/icons-vue';
import SubscriptionCard from './SubscriptionCard.vue';
import SubscriptionCheckoutModal from './SubscriptionCheckoutModal.vue';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  triggerElement: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['update:modelValue', 'success', 'cancel']);

const isMobile = ref(false);
const showCheckoutModal = ref(false);
const isAnimating = ref(false);

// Features list for the modal
const features = [
  {
    icon: '✓',
    title: 'All Watch Faces',
    description: 'Unlock access to our entire library of premium watch faces.'
  },
  {
    icon: '⬇',
    title: 'Instant Access',
    description: 'Download and use your new watch faces immediately.'
  },
  {
    icon: '⚡',
    title: 'Future Updates',
    description: 'Get all new watch faces and updates at no extra cost.'
  },
  {
    icon: '🛡',
    title: 'Secure Payment',
    description: 'Your payment information is always protected.'
  }
];

// Computed property for v-model
const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});

// Check if mobile view
const checkIfMobile = () => {
  isMobile.value = window.innerWidth < 768;
};

// Handle subscribe button click
const handleSubscribe = () => {
  showCheckoutModal.value = true;
};

// Handle successful subscription
const handleSubscriptionSuccess = () => {
  showCheckoutModal.value = false;
  closeModal();
  emit('success');
};

// Handle subscription cancellation
const handleSubscriptionCancel = () => {
  showCheckoutModal.value = false;
};

// Close the modal
const closeModal = () => {
  if (isAnimating.value) return;
  isAnimating.value = true;
  visible.value = false;
};

// Handle modal closed event
const handleClosed = () => {
  isAnimating.value = false;
  emit('cancel');
};

const openModal = () => { visible.value = true }
let trigger: Element | null = null
onMounted(() => {
  checkIfMobile()
  window.addEventListener('resize', checkIfMobile)
  if (props.triggerElement) {
    trigger = document.querySelector(props.triggerElement)
    trigger?.addEventListener('click', openModal)
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', checkIfMobile)
  trigger?.removeEventListener('click', openModal)
})
</script>

<style scoped>
/* Features Grid */
.features-grid {
  margin: 24px 0;
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  border-radius: 12px;
  transition: background-color 0.2s ease;
}

.feature-item:hover {
  background-color: rgba(0, 0, 0, 0.02);
}

.feature-icon {
  width: 24px;
  height: 24px;
  color: var(--dialog-primary);
  flex-shrink: 0;
  margin-top: 2px;
}

.feature-text {
  flex: 1;
}

.feature-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-ink);
  margin: 0 0 4px 0;
}

.feature-description {
  font-size: 13px;
  color: var(--color-muted);
  margin: 0;
  line-height: 1.4;
}

/* Security Note */
.security-note {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-muted);
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
}

.security-note .el-icon {
  font-size: 14px;
}

/* Buttons */
.secondary-button {
  width: 100%;
  background: #f5f5f7;
  color: var(--color-ink);
  border: none;
  padding: 12px 24px;
  font-size: 15px;
  font-weight: 500;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: var(--font-body);
}

.secondary-button:hover {
  background: #e5e5ea;
}


.modal-content :deep(.subscription-button),
.modal-content :deep(.subscription-card__badge) {
  background: var(--dialog-primary);
  box-shadow: none;
}
</style>
