import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';

// Font Awesome
import '@fortawesome/fontawesome-free/css/all.min.css';

// Global styles
import '@/assets/scss/main.scss';

const app = createApp(App);

app.use(createPinia());
app.use(router);

app.mount('#app');
