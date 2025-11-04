const { EmbedBuilder } = require('discord.js');
const { createEmbed } = require('../utils/embed');

module.exports = {
  // Ouverture de ticket \\
  created: {
    embed: createEmbed({
      title: '🎟️ Ticket ouvert',
      description: `
        Bonjour <@{USER_ID}> 👋
        Merci d’avoir ouvert un ticket dans la section **{CATEGORY}**.

        Un membre du staff va bientôt te répondre.
        > 🔒 Pour fermer ce ticket, clique sur le bouton ci-dessous.`,
      color: '#57F287'
    }),
    ephemeral: false // Visble uniquement pas l'utilisateur ?
  },

  // Fermeture de ticket \\
  closed: {
    embed: createEmbed({
      title: '🔒 Ticket fermé',
      description: `Ce ticket a été fermé par <@{USER_ID}>.`,
      color: '#ED4245'
    }),
    ephemeral: false // Visble uniquement pas l'utilisateur ?
  },

  // Reouvrture d'un tickert \\
  reopened: {
    embed: createEmbed({
      title: '🔓 Ticket rouvert',
      description: `Le ticket a été rouvert par <@{USER_ID}>.`,
      color: '#57F287'
    }),
    ephemeral: false // Visble uniquement pas l'utilisateur ?
  },

  // Suppression d'un ticket \\
  deleting: {
    embed: createEmbed({
      title: '🗑️ Suppression du ticket',
      description: 'Ce ticket sera supprimé dans **{COUNTDOWN} secondes**...',
      color: '#ED4245'
    }),
    ephemeral: false // Visble uniquement pas l'utilisateur ?
  },

  // Ronommage d'un ticket \\
  renamed: {
    embed: createEmbed({
      title: '✏️ Ticket renommé',
      description: `Le nom du ticket a été modifié par <@{USER_ID}>.`,
      color: '#5865F2'
    }),
    ephemeral: false // Visble uniquement pas l'utilisateur ?
  },

  // Ajout d'un membre au ticket \\
  added: {
    embed: createEmbed({
      title: '👥 Membre ajouté',
      description: `<@{ADDED_USER_ID}> a été ajouté au ticket par <@{USER_ID}>.`,
      color: '#57F287'
    }),
    ephemeral: false // Visble uniquement pas l'utilisateur ?
  },

  // Ajout impossible sans permission \\
  noPermission: {
    embed: createEmbed({
      title: '🚫 Accès refusé',
      description: `Tu n’as pas la permission d’ajouter quelqu’un à ce ticket.`,
      color: '#ED4245'
    }),
    ephemeral: true // Visble uniquement pas l'utilisateur ?
  }
};
