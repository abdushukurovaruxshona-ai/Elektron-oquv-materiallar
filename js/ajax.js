/**
 * ajax.js — Ma'lumotlarni yuklash va so'rovlarni simulyatsiya qilish
 * Loyiha: EduKatalog (Abdushukurova Ruxshona)
 *
 * fetch() birinchi navbatda ishlatiladi.
 * Agar brauzer file:// protokoli orqali ochilganda CORS sabab
 * so'rov bloklansa, fallback sifatida:
 *   1) XMLHttpRequest uriniladi
 *   2) HTML ichiga joylangan <script id="catalog-fallback"> o'qiladi
 */

(function (window) {
  'use strict';

  const DATA_URL = '../data/catalog.json';
  const DEFAULT_DELAY = 450;

  /**
   * Berilgan millisekund kutish (loading holatini ko'rsatish uchun)
   */
  function wait(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  /**
   * Fallback: HTML ichidagi JSON ni o'qish
   */
  function readEmbeddedData() {
    const node = document.getElementById('catalog-fallback');
    if (!node) return null;
    try {
      return JSON.parse(node.textContent);
    } catch (err) {
      console.error('Fallback JSON ni o‘qishda xatolik:', err);
      return null;
    }
  }

  /**
   * Fallback: XMLHttpRequest orqali yuklash
   */
  function loadWithXHR(url) {
    return new Promise(function (resolve, reject) {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.responseType = 'text';
        xhr.onreadystatechange = function () {
          if (xhr.readyState === 4) {
            const status = xhr.status;
            // file:// holatida status 0 bo'lishi mumkin, lekin javob bor bo'ladi
            if ((status >= 200 && status < 300) || (status === 0 && xhr.responseText)) {
              try {
                resolve(JSON.parse(xhr.responseText));
              } catch (parseErr) {
                reject(new Error('JSON formatini o‘qib bo‘lmadi.'));
              }
            } else {
              reject(new Error('XHR so‘rovi muvaffaqiyatsiz: ' + status));
            }
          }
        };
        xhr.onerror = function () {
          reject(new Error('XHR tarmoq xatosi (file:// cheklovi bo‘lishi mumkin).'));
        };
        xhr.send();
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Fallback: fetch orqali yuklash
   */
  function loadWithFetch(url) {
    return fetch(url, { cache: 'no-store' }).then(function (response) {
      if (!response.ok) {
        throw new Error('Server javobi xato: ' + response.status);
      }
      return response.json();
    });
  }

  /**
   * Katalog ma'lumotlarini yuklash
   * @param {Object} options
   * @param {number} options.delay - sun'iy kechikish (ms)
   * @returns {Promise<Object>}
   */
  function loadCatalog(options) {
    const opts = options || {};
    const delay = typeof opts.delay === 'number' ? opts.delay : DEFAULT_DELAY;

    // fetch -> XHR -> embedded fallback ketma-ketligi
    return wait(delay)
      .then(function () {
        return loadWithFetch(DATA_URL);
      })
      .catch(function (fetchErr) {
        console.warn('fetch() ishlamadi, XHR urinilmoqda:', fetchErr.message);
        return loadWithXHR(DATA_URL);
      })
      .catch(function (xhrErr) {
        console.warn('XHR ham ishlamadi, ichki fallback o‘qilmoqda:', xhrErr.message);
        const embedded = readEmbeddedData();
        if (embedded) {
          console.info('Ma’lumotlar ichki fallback (embedded JSON) orqali yuklandi.');
          return embedded;
        }
        throw new Error(
          'Ma’lumotlarni yuklab bo‘lmadi. Iltimos, sahifani lokal server orqali oching (masalan, VS Code Live Server).'
        );
      });
  }

  /**
   * Aloqa formasini yuborishni simulyatsiya qilish (AJAX mock)
   * @param {Object} formData
   * @returns {Promise<Object>}
   */
  function submitContact(formData) {
    return wait(900).then(function () {
      // Namuna uchun: juda kichik ehtimol bilan xato qaytaramiz (demo),
      // lekin barqarorlik uchun odatda muvaffaqiyat.
      if (formData && formData.email && formData.email.indexOf('fail@') === 0) {
        throw new Error('Server vaqtincha javob bermayapti. Birozdan so‘ng qayta urinib ko‘ring.');
      }
      return {
        success: true,
        message: 'Xabaringiz muvaffaqiyatli yuborildi! Tez orada javob beramiz.',
        receivedAt: new Date().toISOString()
      };
    });
  }

  /**
   * Yangi material qo'shishni simulyatsiya qilish (AJAX mock)
   * @param {Object} material
   * @returns {Promise<Object>}
   */
  function saveMaterial(material) {
    return wait(800).then(function () {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');

      return {
        success: true,
        message: 'Material muvaffaqiyatli qo‘shildi.',
        material: Object.assign({}, material, {
          id: 'mat-' + Date.now(),
          date: y + '-' + m + '-' + d,
          status: 'Kutilmoqda',
          downloads: 0,
          featured: false
        })
      };
    });
  }

  /**
   * Qaror holatini yangilashni simulyatsiya qilish (AJAX mock)
   * @param {string} decisionId
   * @param {string} newStatus
   * @returns {Promise<Object>}
   */
  function updateDecision(decisionId, newStatus) {
    return wait(700).then(function () {
      return {
        success: true,
        decisionId: decisionId,
        status: newStatus,
        message: 'Qaror holati yangilandi.'
      };
    });
  }

  /**
   * Dashboard uchun "jonli" holatni yangilash (namunaviy AJAX so'rovi)
   * @param {Object} stats - joriy o'rganish statistikasi
   * @returns {Promise<Object>}
   */
  function loadLiveSnapshot(stats) {
    return wait(420).then(function () {
      if (window.location.search.indexOf('failLive=1') !== -1) {
        throw new Error('Jonli ma\'lumotlarni olishda vaqtinchalik xatolik yuz berdi.');
      }
      const now = new Date();
      const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

      // O'rganish ko'rsatkichlarini oz-ozdan oshirib, real vaqt taassurotini beramiz
      const updates = {};
      if (stats) {
        Object.keys(stats).forEach(function (id) {
          updates[id] = {
            views: (Number(stats[id].views) || 0) + Math.floor(Math.random() * 4),
            learners: (Number(stats[id].learners) || 0) + (Math.random() > 0.7 ? 1 : 0)
          };
        });
      }

      return {
        success: true,
        updatedAt: time,
        onlineDelta: Math.floor(Math.random() * 5) - 2,
        studyUpdates: updates,
        newEvent: {
          time: time,
          action: Math.random() > 0.35 ? 'Kirdi' : 'Chiqdi'
        }
      };
    });
  }

  /**
   * Foydalanuvchi kirish/chiqish hodisasini yuborish (simulyatsiya)
   * @param {string} action - "Kirdi" yoki "Chiqdi"
   * @returns {Promise<Object>}
   */
  function logPresence(action) {
    return wait(320).then(function () {
      const now = new Date();
      return {
        success: true,
        action: action,
        time: String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0')
      };
    });
  }

  // Global nom maydoniga chiqarish
  window.DataAPI = {
    loadCatalog: loadCatalog,
    submitContact: submitContact,
    saveMaterial: saveMaterial,
    updateDecision: updateDecision,
    loadLiveSnapshot: loadLiveSnapshot,
    logPresence: logPresence
  };

})(window);
