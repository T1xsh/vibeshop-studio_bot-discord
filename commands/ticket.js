const { SlashCommandBuilder, ActionRowBuilder, StringSelectMenuBuilder, ChannelType, PermissionFlagsBits } = require('discord.js');
const { createEmbed } = require('../utils/embed');
require('dotenv').config();

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Système de tickets')
    .addSubcommand(sub =>
      sub
        .setName('add')
        .setDescription('Envoie le message pour ouvrir un ticket')
    ),

  async execute(interaction) {
    // Vérif admin
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: '❌ Tu n’as pas la permission d’utiliser cette commande.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Création de l'embed
    const embed = createEmbed({
      title: '🎟️ Système de Tickets',
      description: `
Besoin d’aide ? Sélectionne ci-dessous le type de ticket que tu veux ouvrir :
> 📦 Commande
> 🛠 Support
> ⚙ Problème technique
> ❓ Autre

Un salon privé sera automatiquement créé pour toi.`,
      color: '#5865F2',
      footer: 'VibeShop - Studio • Gestion des tickets'
    });

    // Création du menu déroulant
    const menu = new StringSelectMenuBuilder()
      .setCustomId('ticket_select')
      .setPlaceholder('🎫 Choisis le type de ticket...')
      .addOptions([
        { label: '📦 Commande', value: 'command', description: 'Ouvrir un ticket pour une commande' },
        { label: '🛠 Support', value: 'support', description: 'Besoin d’aide générale' },
        { label: '⚙ Problème technique', value: 'technical', description: 'Signaler un bug ou un problème' },
        { label: '❓ Autre', value: 'other', description: 'Autre demande' },
      ]);

    const row = new ActionRowBuilder().addComponents(menu);

    // Envoie du message
    await interaction.channel.send({ embeds: [embed], components: [row] });

    await interaction.editReply({ content: '✅ Message de ticket envoyé avec succès.', ephemeral: true });
  }
};
