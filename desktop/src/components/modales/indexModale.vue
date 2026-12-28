<template>
  <div class="modal-wrapper">
    <!-- Zone image (en haut de la carte) -->
    <div class="image-container">
      <img
        :src="currentSlide.image"
        :alt="currentSlide.title"
        class="slide-image"
      />
    </div>

    <!-- Zone contenu (en bas de la carte) -->
    <div class="content-container">
      <div class="text-block">
        <h3>{{ currentSlide.title }}</h3>
        <p>{{ currentSlide.description }}</p>
      </div>

      <!-- Barre du bas : indicateurs + boutons -->
      <div class="footer">
        <!-- Indicateurs (dots) -->
        <div class="dots">
          <span
            v-for="(_, index) in slides"
            :key="index"
            :class="['dot', { active: index === currentIndex }]"
            @click="currentIndex = index"
          ></span>
        </div>

        <!-- Boutons d'action -->
        <div class="actions">
          <SecondButton label="passer" @click="prevSlide"/>
          <MainButton @click="nextSlide" :label="isLastSlide ? 'Commencer' : 'Suivant'"/>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, computed } from 'vue';
import MainButton from '../buttons/mainButton/mainButton.vue';
import SecondButton from '../buttons/secondButton.vue';
import { authStore } from '../../stores/authStore';

interface OnboardingSlide {
  title: string;
  description: string;
  image: string;
}

export default defineComponent({
  name: 'OnboardingModal',
  components: {
    MainButton,
    SecondButton
  },
  emits: ['finish', 'skip'],
  setup(_, { emit }) {
    const auth = authStore();
    // 👇 Tableau de vos slides : remplacez simplement les chemins d'images et les textes
    const slides = ref<OnboardingSlide[]>([
      {
        title: 'Bienvenue dans Kajate',
        description:
          'Un logiciel conçu pour les professionnels de la comptabilité. Scannez vos factures et centralisez vos pièces en local.',
        image: '/Gemini_Generated_Image_3315845a4e41b49a (1).jpeg',
      },
      {
        title: 'Contrôle & Équilibre',
        description:
          'Vérification automatique de la cohérence HT, TVA et TTC avec reconstruction précise des lignes de détail.',
        image: '/Gemini_Generated_Image_3315845a4e41b49a (2).jpeg', // Remplacez par le nom de votre 2e image dans /public
      },
      {
        title: 'Partie double & Apprentissage',
        description:
          'Générez des écritures équilibrées (Débit = Crédit) et mémorisez les comptes de vos fournisseurs.',
        image: '/Gemini_Generated_Image_3315845a4e41b49a.jpeg', // Remplacez par le nom de votre 3e image dans /public
      },
    ]);

    const currentIndex = ref(0);

    const currentSlide = computed(() => slides.value[currentIndex.value]);
    const isLastSlide = computed(() => currentIndex.value === slides.value.length - 1);

    async function nextSlide() {
      if (isLastSlide.value) {
        await auth.completeOnboarding();
        emit('finish');
      } else {
        currentIndex.value++;
      }
    }

    function prevSlide() {
      if (currentIndex.value > 0) {
        currentIndex.value--;
      }
    }

    function skipOnboarding() {
      emit('skip');
    }

    return {
      auth,
      slides,
      currentIndex,
      currentSlide,
      isLastSlide,
      nextSlide,
      prevSlide,
      skipOnboarding,
    };
  },
});
</script>

<style scoped>
.modal-wrapper {
  background: var(--modal-background-color);
  width: 600px;
  height: 460px;
  display: flex;
  flex-direction: column;
  border-radius: 1.5rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
}

.image-container {
  width: 100%;
  height: 270px;
  background: var(--modal-background-second-color);
  overflow: hidden;
}

.slide-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.content-container {
  flex: 1;
  padding: 1.5rem 1.75rem 1.25rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.text-block {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.text-block h3 {
  color: var(--font-color-tertiary);
  font-weight: 500;
  font-size: 1.15rem;
  letter-spacing: -0.01em;
}

.text-block p {
  color: var(--font-color-primary);
  font-size: 0.88rem;
  line-height: 1.45;
}

.footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dots {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--active-color);
  cursor: pointer;
  transition: width 0.2s ease, background 0.2s ease;
}

.dot.active {
  width: 18px;
  background: var(--font-color-tertiary);
}

.actions {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.secondary-btn {
  padding: 0.55rem 1rem;
  border-radius: 0.6rem;
  background: var(--active-color);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: var(--font-color-secondary);
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.18s ease;
}

.secondary-btn:hover {
  background: var(--button-hover-color);
}
</style>