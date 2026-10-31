import React from 'react';
import ServerError from '../pages/errors/ServerError';

// Rattrape les plantages d'affichage : au lieu d'un écran blanc, une page d'erreur claire
export default class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Erreur interface :', error, info);
  }

  render() {
    if (this.state.error) {
      return <ServerError error={this.state.error} onRetry={() => { this.setState({ error: null }); }} />;
    }
    return this.props.children;
  }
}
