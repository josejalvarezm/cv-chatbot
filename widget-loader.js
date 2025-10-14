/**
 * MyCVChatbot Widget Loader
 * 
 * This script can be embedded in the main portfolio site to load the chatbot
 * as a floating widget or iframe.
 * 
 * Usage in portfolio:
 * <script src="https://chatbot.{YOUR_DOMAIN}/widget-loader.js"></script>
 * <script>
 *   MyCVChatbot.init({
 *     mode: 'widget', // or 'inline', 'fullscreen'
 *     position: 'bottom-right',
 *     theme: 'auto' // 'light', 'dark', 'auto'
 *   });
 * </script>
 */

(function() {
  'use strict';

  const MyCVChatbot = {
    config: {
      chatbotUrl: 'https://chatbot.{YOUR_DOMAIN}',
      mode: 'widget',
      position: 'bottom-right',
      theme: 'auto'
    },

    init: function(options) {
      this.config = { ...this.config, ...options };
      
      if (this.config.mode === 'widget') {
        this.createWidget();
      } else if (this.config.mode === 'inline') {
        this.createInline();
      }
    },

    createWidget: function() {
      // Create floating button
      const button = document.createElement('button');
      button.id = 'mycv-chatbot-button';
      button.innerHTML = '💬';
      button.style.cssText = `
        position: fixed;
        ${this.config.position.includes('bottom') ? 'bottom: 20px;' : 'top: 20px;'}
        ${this.config.position.includes('right') ? 'right: 20px;' : 'left: 20px;'}
        width: 60px;
        height: 60px;
        border-radius: 50%;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        font-size: 24px;
        border: none;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 9998;
        transition: transform 0.2s;
      `;
      
      button.addEventListener('mouseenter', () => {
        button.style.transform = 'scale(1.1)';
      });
      
      button.addEventListener('mouseleave', () => {
        button.style.transform = 'scale(1)';
      });
      
      button.addEventListener('click', () => {
        this.toggleChatbot();
      });
      
      document.body.appendChild(button);
    },

    toggleChatbot: function() {
      let iframe = document.getElementById('mycv-chatbot-iframe');
      
      if (!iframe) {
        iframe = this.createIframe();
        document.body.appendChild(iframe);
        
        // Animate in
        setTimeout(() => {
          iframe.style.opacity = '1';
          iframe.style.transform = 'scale(1)';
        }, 10);
      } else {
        // Animate out and remove
        iframe.style.opacity = '0';
        iframe.style.transform = 'scale(0.9)';
        setTimeout(() => {
          iframe.remove();
        }, 300);
      }
    },

    createIframe: function() {
      const iframe = document.createElement('iframe');
      iframe.id = 'mycv-chatbot-iframe';
      iframe.src = this.config.chatbotUrl;
      iframe.style.cssText = `
        position: fixed;
        ${this.config.position.includes('bottom') ? 'bottom: 90px;' : 'top: 90px;'}
        ${this.config.position.includes('right') ? 'right: 20px;' : 'left: 20px;'}
        width: 400px;
        height: 600px;
        border: none;
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.2);
        z-index: 9999;
        opacity: 0;
        transform: scale(0.9);
        transition: opacity 0.3s, transform 0.3s;
      `;
      
      // Responsive sizing
      if (window.innerWidth < 768) {
        iframe.style.width = 'calc(100vw - 40px)';
        iframe.style.height = 'calc(100vh - 110px)';
      }
      
      return iframe;
    },

    createInline: function() {
      // For inline embedding in a specific container
      const container = document.getElementById('chatbot-container');
      if (!container) {
        console.error('Chatbot container not found');
        return;
      }
      
      const iframe = document.createElement('iframe');
      iframe.src = this.config.chatbotUrl;
      iframe.style.cssText = `
        width: 100%;
        height: 600px;
        border: none;
        border-radius: 12px;
      `;
      
      container.appendChild(iframe);
    }
  };

  // Expose to global scope
  window.MyCVChatbot = MyCVChatbot;
})();
