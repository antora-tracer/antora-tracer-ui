;(function () {
  'use strict'

  var toggleButton = null // the sidebar expand/collapse-all toggle, once built

  // Per-section carets are delegated so the embedded (mobile) TOC clone works too.
  document.addEventListener('click', function (e) {
    var toggle = e.target.closest && e.target.closest('.toc-item-toggle')
    if (!toggle) return
    var collapsed = toggle.parentNode.classList.toggle('collapsed')
    toggle.setAttribute('aria-expanded', String(!collapsed))
    syncAll()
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

    toggleButton = document.createElement('button')
    toggleButton.type = 'button'
    toggleButton.className = 'toc-levels-toggle'
    toggleButton.addEventListener('click', function () {
      setAll(!allCollapsed())
    })
    // placed before the sidebar collapse button so the header controls cluster on the right
    title.insertBefore(toggleButton, title.querySelector('.toc-collapse-btn'))
    syncAll()
  }

  function menu () {
    return document.querySelector('aside.toc.sidebar .toc-menu')
  }

  function sections () {
    var m = menu()
    return m ? [].slice.call(m.querySelectorAll('.toc-item.has-children')) : []
  }

  function allCollapsed () {
    var items = sections()
    return items.length > 0 && items.every(function (item) {
      return item.classList.contains('collapsed')
    })
  }

  function setAll (collapsed) {
    sections().forEach(function (item) {
      item.classList.toggle('collapsed', collapsed)
      var toggle = item.querySelector('.toc-item-toggle')
      if (toggle) toggle.setAttribute('aria-expanded', String(!collapsed))
    })
    syncAll()
  }

  // the icon shows the current state (unfolded by default, folded when everything is collapsed)
  function syncAll () {
    if (!toggleButton) return
    var collapsed = allCollapsed()
    toggleButton.classList.toggle('is-active', collapsed)
    var label = collapsed ? 'Expand all sections' : 'Collapse all sections'
    toggleButton.title = label
    toggleButton.setAttribute('aria-label', label)
  }
})()
