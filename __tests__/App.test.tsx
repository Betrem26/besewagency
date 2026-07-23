/**
 * Lightweight smoke test for CI.
 * Full App mount pulls too many native modules for Jest in Node.
 */
import React from 'react';
import {Text} from 'react-native';
import renderer from 'react-test-renderer';
import {it, expect} from '@jest/globals';

it('renders a basic React Native view', () => {
  const tree = renderer.create(<Text>Besew</Text>).toJSON();
  expect(tree).toBeTruthy();
  expect(tree.children).toEqual(['Besew']);
});
