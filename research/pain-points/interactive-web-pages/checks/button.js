const button = document.createElement('button');
button.textContent = 0;
button.addEventListener('click', () => button.textContent++);
document.body.append(button);
