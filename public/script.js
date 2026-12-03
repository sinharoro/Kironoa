(function () {
  "use strict";

  var NAV_ITEMS = [
    { label: "Home", id: "home" },
    { label: "Projects", id: "projects" },
    { label: "Skills", id: "skills" },
    { label: "Experience", id: "experience" },
    { label: "About", id: "about" },
    { label: "Contact", id: "contact" },
  ];

  function buildNav() {
    if (document.getElementById("siteNav")) {
      return;
    }

    var nav = document.createElement("nav");
    nav.id = "siteNav";
    nav.className = "site-nav";
    nav.setAttribute("aria-label", "Main navigation");

    var list = document.createElement("ul");
    list.className = "nav-list";

    NAV_ITEMS.forEach(function (item) {
      var li = document.createElement("li");
      var button = document.createElement("button");
      button.type = "button";
      button.className = "nav-link";
      button.dataset.target = item.id;
      button.textContent = item.label;
      li.appendChild(button);
      list.appendChild(li);
    });

    var dropdownItem = document.createElement("li");
    dropdownItem.className = "dropdown";

    var dropdownButton = document.createElement("button");
    dropdownButton.id = "dropdownBtn";
    dropdownButton.type = "button";
    dropdownButton.setAttribute("aria-haspopup", "true");
    dropdownButton.setAttribute("aria-expanded", "false");
    dropdownButton.innerHTML = 'Connect <span class="dropdown-arrow" aria-hidden="true">▼</span>';

    var dropdownMenu = document.createElement("ul");
    dropdownMenu.id = "dropdownMenu";
    dropdownMenu.className = "dropdown-menu";
    dropdownMenu.setAttribute("role", "menu");
    dropdownMenu.innerHTML =
      '<li role="none"><a role="menuitem" href="https://www.facebook.com/SinhaRoro" target="_blank" rel="noopener noreferrer">Facebook</a></li>' +
      '<li role="none"><a role="menuitem" href="https://www.instagram.com/sinharoro/" target="_blank" rel="noopener noreferrer">Instagram</a></li>' +
      '<li role="none"><a role="menuitem" href="mailto:kirigayaroro@gmail.com">Email</a></li>' +
      '<li role="none"><a role="menuitem" href="https://github.com/sinharoro/Kironoa" target="_blank" rel="noopener noreferrer">GitHub</a></li>';

    dropdownItem.appendChild(dropdownButton);
    dropdownItem.appendChild(dropdownMenu);
    list.appendChild(dropdownItem);
    nav.appendChild(list);
    document.body.appendChild(nav);

    function setOpen(isOpen) {
      dropdownButton.setAttribute("aria-expanded", isOpen ? "true" : "false");
      dropdownMenu.classList.toggle("show", isOpen);
    }

    nav.querySelectorAll(".nav-link").forEach(function (button) {
      button.addEventListener("click", function () {
        var target = document.getElementById(button.dataset.target);
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
        }
      });
    });

    dropdownButton.addEventListener("click", function (event) {
      event.stopPropagation();
      setOpen(dropdownButton.getAttribute("aria-expanded") !== "true");
    });

    dropdownMenu.addEventListener("click", function () {
      setOpen(false);
    });

    document.addEventListener("click", function (event) {
      if (!dropdownItem.contains(event.target)) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && dropdownMenu.classList.contains("show")) {
        setOpen(false);
        dropdownButton.focus();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildNav);
  } else {
    buildNav();
  }
})();
