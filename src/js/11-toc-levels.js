;(function () {
  'use strict'

  // Per-section carets are delegated so the embedded (mobile) TOC clone works too.
  document.addEventListener('click', function (e) {
    var toggle = e.target.closest && e.target.closest('.toc-item-toggle')
    if (!toggle) return
    var item = toggle.parentNode
    var collapsed = item.classList.toggle('collapsed')
    toggle.setAttribute('aria-expanded', String(!collapsed))
  })

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }

  function init () {
    var sidebar = document.querySelector('aside.toc.sidebar')
    if (!sidebar) return
    if (window.innerWidth < 1024) return // sidebar TOC is desktop-only

    var menu = sidebar.querySelector('.toc-menu')
    var title = menu && menu.querySelector('h3')
    if (!title || !menu.querySelector('.toc-item-toggle')) return // no sections to expand

    function makeButton (className, label, onClick) {
      var button = document.createElement('button')
      button.type = 'button'
      button.className = className
      button.title = label
      button.setAttribute('aria-label', label)
      button.addEventListener('click', onClick)
      return button
    }

    function setAll (collapsed) {
      find('.toc-item.has-children', menu).forEach(function (item) {
        item.classList.toggle('collapsed', collapsed)
        var toggle = item.querySelector('.toc-item-toggle')
        if (toggle) toggle.setAttribute('aria-expanded', String(!collapsed))
      })
    }

    var levels = document.createElement('span')
    levels.className = 'toc-levels'
    levels.appendChild(makeButton('toc-expand-all', 'Expand all sections', function () { setAll(false) }))
    levels.appendChild(makeButton('toc-collapse-all', 'Collapse all sections', function () { setAll(true) }))
    // placed before the sidebar collapse button so the header controls cluster on the right
    title.insertBefore(levels, title.querySelector('.toc-collapse-btn'))
  }

  function find (selector, from) {
    return [].slice.call((from || document).querySelectorAll(selector))
  }
})()
